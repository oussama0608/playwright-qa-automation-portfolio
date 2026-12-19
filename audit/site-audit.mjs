#!/usr/bin/env node
// Launch-readiness audit. Crawls a site you own or are authorised to test, runs passive checks
// (functionality, links, speed, mobile, security headers, accessibility) and writes a client-ready report.
// It never submits forms, never logs in and never sends attack traffic.
import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { RULES, SEV_ORDER, CAT_ORDER, LANGS, A11Y_FIX, A11Y_SEV, A11Y_AR } from './rules.mjs';
import { renderReport } from './report.mjs';

const require = createRequire(import.meta.url);

const USAGE = `Usage: node audit/site-audit.mjs <url> [options]

  --authorized        Required for any host other than localhost: confirms you own the site
                      or have the owner's permission to test it.
  --max-pages <n>     Pages to crawl from the start URL (default 12)
  --lang <list>       Report language(s): en, es, fr, ar. Comma-separated for several (default en)
  --out <dir>         Output folder (default audit-output/<host>-<timestamp>)
  --auditor <name>    Name shown as "Prepared by"
  --no-external       Skip checking links to other sites
  --pdf               Also export each report as PDF
  --sample            Mark the report as a sample (practice site, not a client)
  --from <dir>        Re-render the reports from an earlier run's findings.json without crawling
                      again. Edit findings.json first to drop false positives or add manual findings.
`;

function parseArgs(argv) {
  const o = { maxPages: 12, langs: ['en'], out: null, authorized: false, external: true, pdf: false, sample: false, auditor: process.env.AUDITOR_NAME || '', maxLinks: 250, delay: 300 };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--max-pages') o.maxPages = Math.max(1, Number(argv[++i]) || 12);
    else if (a === '--lang') o.langs = String(argv[++i] || 'en').split(',').map((s) => s.trim()).filter((s) => LANGS.includes(s));
    else if (a === '--out') o.out = argv[++i];
    else if (a === '--auditor') o.auditor = argv[++i] || '';
    else if (a === '--authorized') o.authorized = true;
    else if (a === '--no-external') o.external = false;
    else if (a === '--pdf') o.pdf = true;
    else if (a === '--sample') o.sample = true;
    else if (a === '--from') o.from = argv[++i];
    else if (a === '--help' || a === '-h') o.help = true;
    else rest.push(a);
  }
  if (!o.langs.length) o.langs = ['en'];
  o.url = rest[0];
  return o;
}

const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
const firstLine = (s) => String(s || '').split('\n')[0].slice(0, 200);
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])$/;
const SKIP_EXT = /\.(pdf|zip|rar|7z|gz|png|jpe?g|gif|webp|avif|svg|ico|mp4|webm|mp3|wav|docx?|xlsx?|pptx?|csv|xml|json|txt|exe|dmg|apk)$/i;
const SKIP_PATH = /(log-?out|sign-?out|delete|remove|destroy|unsubscribe)/i;

function norm(u) {
  const x = new URL(u);
  x.hash = '';
  if (x.pathname.length > 1 && x.pathname.endsWith('/')) x.pathname = x.pathname.slice(0, -1);
  return x.href;
}

// ---------- findings store ----------
const store = new Map();
function add(rule, url, detail = '', sev) {
  const base = RULES[rule];
  const s = sev || base.sev;
  let f = store.get(rule);
  if (!f) { f = { rule, cat: base.cat, sev: s, instances: [] }; store.set(rule, f); }
  else if (SEV_ORDER[s] < SEV_ORDER[f.sev]) f.sev = s;
  if (!f.instances.some((i) => i.url === url && i.detail === detail)) f.instances.push({ url, detail });
}
function addA11y(v, url) {
  const key = 'a11y:' + v.id;
  const s = A11Y_SEV[v.impact] || 'low';
  let f = store.get(key);
  if (!f) { f = { rule: key, cat: 'a11y', sev: s, axeId: v.id, axeHelp: v.help, helpUrl: String(v.helpUrl).split('?')[0], instances: [] }; store.set(key, f); }
  f.instances.push({ url, detail: `${v.nodes}× ${v.sample}`.slice(0, 160) });
}

// ---------- code that runs inside the page ----------
const INIT = () => {
  window.__audit = { lcp: 0, cls: 0 };
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__audit.lcp = e.startTime; })
      .observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__audit.cls += e.value; })
      .observe({ type: 'layout-shift', buffered: true });
  } catch { /* metric not supported */ }
};

const COLLECT = () => {
  const abs = (u) => { try { return new URL(u, location.href).href; } catch { return null; } };
  const q = (s) => Array.from(document.querySelectorAll(s));
  const meta = (n) => (document.querySelector(`meta[name="${n}" i]`)?.getAttribute('content') || '').trim();
  const nav = performance.getEntriesByType('navigation')[0];
  return {
    title: document.title.trim(),
    description: meta('description'),
    robots: meta('robots'),
    viewport: meta('viewport'),
    lang: (document.documentElement.getAttribute('lang') || '').trim(),
    h1: q('h1').length,
    og: !!document.querySelector('meta[property="og:title"], meta[property="og:image"]'),
    favicon: !!document.querySelector('link[rel~="icon"]'),
    links: q('a[href]').map((a) => abs(a.getAttribute('href'))).filter(Boolean),
    brokenImages: q('img').filter((i) => i.complete && i.naturalWidth === 0 && i.getAttribute('src')).map((i) => i.currentSrc || i.src),
    mixed: location.protocol === 'https:'
      ? q('img[src^="http:"],script[src^="http:"],iframe[src^="http:"],link[rel="stylesheet"][href^="http:"]').map((e) => e.src || e.href)
      : [],
    forms: q('form').map((f) => ({
      action: abs(f.getAttribute('action') || location.href),
      method: (f.getAttribute('method') || 'get').toLowerCase(),
      hasPassword: !!f.querySelector('input[type=password]'),
      fields: Array.from(f.querySelectorAll('input,select,textarea'))
        .filter((e) => !['hidden', 'submit', 'button', 'image', 'reset'].includes(e.type))
        .map((e) => e.name || e.id || e.type).slice(0, 12),
    })),
    ttfb: nav ? Math.round(nav.responseStart) : null,
    lcp: Math.round(window.__audit?.lcp || 0),
    cls: Number((window.__audit?.cls || 0).toFixed(3)),
  };
};

const MOBILE_COLLECT = () => {
  const vw = window.innerWidth;
  const sel = (el) => {
    if (el.id) return '#' + el.id;
    const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    return el.tagName.toLowerCase() + cls;
  };
  const visible = (r) => r.width > 0 && r.height > 0;
  const wide = Array.from(document.querySelectorAll('body *')).filter((el) => {
    const r = el.getBoundingClientRect();
    return visible(r) && r.right > vw + 2 && getComputedStyle(el).position !== 'fixed';
  }).slice(0, 3).map(sel);
  const taps = Array.from(document.querySelectorAll('a[href],button,[role=button],input[type=submit],input[type=button]')).filter((el) => {
    if (el.closest('p')) return false; // inline text links are exempt from target-size rules
    const r = el.getBoundingClientRect();
    return visible(r) && (r.width < 24 || r.height < 24);
  });
  return { overflow: document.documentElement.scrollWidth - vw, wide, taps: taps.length, tapSample: taps.slice(0, 3).map(sel) };
};

// ---------- per-page passes ----------
async function auditDesktop(ctx, url, isFirst, state) {
  const page = await ctx.newPage();
  const rec = { url, finalUrl: url, status: 'ERR', title: '', links: [], metrics: null };
  const consoleErrors = new Set(); const jsErrors = new Set(); const failed = new Map();
  const net = { bytes: 0, count: 0, byId: new Map() };
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true }); // measure every page cold
  cdp.on('Network.responseReceived', (e) => {
    const h = e.response.headers || {};
    net.byId.set(e.requestId, { url: e.response.url, type: e.type, enc: h['content-encoding'] || h['Content-Encoding'] || '' });
  });
  cdp.on('Network.loadingFinished', (e) => {
    net.bytes += e.encodedDataLength; net.count += 1;
    const r = net.byId.get(e.requestId); if (r) r.size = e.encodedDataLength;
  });
  page.on('console', (m) => { if (m.type() === 'error' && !/^Failed to load resource/.test(m.text())) consoleErrors.add(m.text().slice(0, 240)); });
  page.on('pageerror', (e) => jsErrors.add(String(e.message || e).slice(0, 240)));
  page.on('requestfailed', (r) => { const f = r.failure()?.errorText || 'failed'; if (!/ERR_ABORTED/.test(f)) failed.set(r.url(), f); });
  page.on('response', (r) => { if (r.status() >= 400 && r.request().resourceType() !== 'document') failed.set(r.url(), 'HTTP ' + r.status()); });

  let resp;
  try {
    resp = await page.goto(url, { waitUntil: 'load', timeout: 30000 });
    await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
  } catch (e) {
    add('page-error-status', url, firstLine(e.message), isFirst ? 'critical' : 'high');
    await page.close();
    return rec;
  }
  rec.status = resp ? resp.status() : 'ERR';
  rec.finalUrl = norm(page.url());
  if (new URL(rec.finalUrl).origin !== state.origin) { rec.offsite = true; await page.close(); return rec; }
  const u = rec.finalUrl;
  if (typeof rec.status === 'number' && rec.status >= 400 && (isFirst || rec.status >= 500)) {
    add('page-error-status', u, 'HTTP ' + rec.status, isFirst ? 'critical' : 'high');
  }

  const d = await page.evaluate(COLLECT).catch(() => null);
  if (!d) { await page.close(); return rec; }
  rec.title = d.title; rec.links = d.links;
  rec.metrics = { ttfb: d.ttfb, lcp: d.lcp, cls: d.cls, bytes: net.bytes, requests: net.count };
  if (d.favicon) state.hasFaviconLink = true;

  for (const e of jsErrors) add('js-exception', u, e);
  for (const e of consoleErrors) add('console-error', u, e);
  for (const [ru, why] of failed) add('request-failed', u, `${why} ${ru}`.slice(0, 220), /\.(js|css)(\?|$)/i.test(ru) ? 'high' : 'medium');
  for (const src of d.brokenImages) add('broken-image', u, String(src).slice(0, 200));
  for (const src of d.mixed) add('mixed-content', u, String(src).slice(0, 200));

  if (typeof rec.status === 'number' && rec.status < 400) {
    if (!d.title) add('missing-title', u);
    if (!d.description) add('missing-meta-description', u);
    if (d.h1 !== 1) add('h1-issues', u, `${d.h1} × <h1>`);
    if (!d.lang) add('missing-lang', u);
    if (!d.og) add('missing-og', u);
    if (!d.viewport) add('no-viewport', u);
    const xr = resp ? resp.headers()['x-robots-tag'] || '' : '';
    if (/noindex/i.test(d.robots) || /noindex/i.test(xr)) add('noindex', u, d.robots || xr);
  }

  const sec = (ms) => (ms / 1000).toFixed(1) + ' s';
  if (d.lcp > 4000) add('slow-lcp', u, sec(d.lcp), 'high'); else if (d.lcp > 2500) add('slow-lcp', u, sec(d.lcp), 'medium');
  if (d.ttfb > 1800) add('slow-ttfb', u, d.ttfb + ' ms', 'medium'); else if (d.ttfb > 800) add('slow-ttfb', u, d.ttfb + ' ms', 'low');
  const mb = (net.bytes / 1048576).toFixed(1) + ' MB';
  if (net.bytes > 4 * 1048576) add('heavy-page', u, mb, 'medium'); else if (net.bytes > 2 * 1048576) add('heavy-page', u, mb, 'low');
  if (d.cls > 0.25) add('layout-shift', u, String(d.cls), 'medium'); else if (d.cls > 0.1) add('layout-shift', u, String(d.cls), 'low');
  for (const r of net.byId.values()) {
    if (!r.size || r.url.startsWith('data:')) continue;
    const kb = Math.round(r.size / 1024) + ' KB ';
    if (r.type === 'Image' && r.size > 400 * 1024) add('large-images', u, (kb + r.url).slice(0, 200));
    if (['Document', 'Script', 'Stylesheet'].includes(r.type) && !r.enc && r.size > 20 * 1024 && state.sameSite(r.url)) add('no-compression', u, (kb + r.url).slice(0, 200));
  }

  for (const f of d.forms) {
    const key = [f.method, f.action, f.fields.join(',')].join('|');
    if (!state.formKeys.has(key)) { state.formKeys.add(key); state.forms.push({ page: u, action: f.action, method: f.method, fields: f.fields }); }
    let insecure = false;
    try { const a = new URL(f.action); insecure = a.protocol === 'http:' && !LOCAL_HOST.test(a.hostname); } catch { /* unparsable action */ }
    if (insecure) add('insecure-form', u, f.action, f.hasPassword ? 'critical' : 'high');
  }

  if (isFirst && resp) securityHeaders(resp.headers(), u, state);

  try {
    await page.addScriptTag({ content: state.axeSource });
    const violations = await page.evaluate(async () => {
      const res = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }, resultTypes: ['violations'] });
      return res.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, helpUrl: v.helpUrl, nodes: v.nodes.length, sample: (v.nodes[0]?.target || []).join(' ') }));
    });
    for (const v of violations) addA11y(v, u);
  } catch (e) { state.notes.push(`axe skipped on ${u}: ${firstLine(e.message)}`); }

  if (state.shots.filter((s) => s.kind === 'desktop').length < 3) {
    state.shots.push({ kind: 'desktop', url: u, b64: (await page.screenshot({ type: 'jpeg', quality: 55 })).toString('base64') });
  }
  await page.close();
  return rec;
}

function securityHeaders(h, u, state) {
  const loc = new URL(u);
  const https = loc.protocol === 'https:';
  if (!https && !LOCAL_HOST.test(loc.hostname)) add('no-https', u);
  if (https && !h['strict-transport-security']) add('missing-hsts', u);
  const csp = h['content-security-policy'] || '';
  if (!csp) add('missing-csp', u);
  if (!h['x-content-type-options']) add('missing-xcto', u);
  if (!h['x-frame-options'] && !/frame-ancestors/i.test(csp)) add('missing-frame-protection', u);
  if (!h['referrer-policy']) add('missing-referrer-policy', u);
  const disclosed = [h['server'], h['x-powered-by']].filter((v) => v && /\d/.test(v));
  if (disclosed.length) add('version-disclosure', u, disclosed.join(' | '));
  state.https = https;
}

async function auditMobile(ctx, url, state) {
  const page = await ctx.newPage();
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 30000 });
    await page.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {});
    const m = await page.evaluate(MOBILE_COLLECT);
    if (m.overflow > 2) add('h-overflow-mobile', url, `+${m.overflow}px ${m.wide.join(', ')}`.trim().slice(0, 200));
    if (m.taps >= 8) add('small-tap-targets', url, `${m.taps}× ${m.tapSample.join(', ')}`.slice(0, 200));
    if (state.shots.filter((s) => s.kind === 'mobile').length < 3) {
      state.shots.push({ kind: 'mobile', url, b64: (await page.screenshot({ type: 'jpeg', quality: 55 })).toString('base64') });
    }
  } catch (e) { state.notes.push(`mobile pass skipped on ${url}: ${firstLine(e.message)}`); }
  await page.close();
}

// ---------- site-level checks ----------
async function siteChecks(ctx, state) {
  const o = state.origin;
  const get = (p, extra = {}) => ctx.request.get(p.startsWith('http') ? p : o + p, { failOnStatusCode: false, timeout: 15000, maxRedirects: 5, ...extra }).catch(() => null);
  const isFile = (r) => r && r.status() === 200 && !/text\/html/i.test(r.headers()['content-type'] || '');

  const robots = await get('/robots.txt');
  let robotsTxt = '';
  if (isFile(robots)) robotsTxt = await robots.text();
  else add('missing-robots', o + '/robots.txt', robots ? 'HTTP ' + robots.status() : 'no response');
  if (!/^\s*sitemap:/im.test(robotsTxt)) {
    const sm = await get('/sitemap.xml');
    if (!isFile(sm)) add('missing-sitemap', o + '/sitemap.xml', sm ? 'HTTP ' + sm.status() : 'no response');
  }
  const nf = await get('/qa-audit-missing-page-' + Date.now().toString(36));
  if (nf && nf.status() < 400) add('soft-404', nf.url(), 'HTTP ' + nf.status());
  if (!state.hasFaviconLink) {
    const fav = await get('/favicon.ico');
    if (!fav || fav.status() !== 200) add('missing-favicon', o + '/favicon.ico');
  }
  const host = new URL(o);
  if (state.https && !LOCAL_HOST.test(host.hostname)) {
    const r = await get('http://' + host.host + '/', { maxRedirects: 0, timeout: 10000 });
    if (r) {
      const to = r.headers()['location'] || '';
      if (!(r.status() >= 300 && r.status() < 400 && to.startsWith('https://'))) add('no-https-redirect', 'http://' + host.host + '/', 'HTTP ' + r.status());
    }
  }
  for (const c of await ctx.cookies()) {
    if (!state.sameSite('https://' + c.domain.replace(/^\./, ''))) continue;
    const sessionLike = /sess|sid|auth|token|login|jwt/i.test(c.name);
    const missing = [];
    if (state.https && !c.secure) missing.push('Secure');
    if (sessionLike && !c.httpOnly) missing.push('HttpOnly');
    if (missing.length) add('cookie-flags', o, `${c.name}: ${missing.join(', ')}`, sessionLike ? 'medium' : 'low');
  }
}

async function probe(ctx, url) {
  const go = (method) => ctx.request.fetch(url, { method, timeout: 15000, failOnStatusCode: false, maxRedirects: 5 });
  try {
    let r = await go('HEAD');
    if (r.status() >= 400) r = await go('GET'); // some servers reject HEAD
    return r.status();
  } catch (e) { return firstLine(e.message); }
}

async function checkLinks(ctx, state, pages, opts) {
  const crawled = new Map();
  for (const p of pages) { crawled.set(p.url, p.status); crawled.set(p.finalUrl, p.status); }
  const sources = new Map();
  for (const p of pages) for (const href of p.links || []) {
    if (!/^https?:/i.test(href)) continue;
    let key; try { key = norm(href); } catch { continue; }
    if (!sources.has(key)) sources.set(key, new Set());
    sources.get(key).add(p.finalUrl);
  }
  let targets = [...sources.keys()].filter((u) => !crawled.has(u));
  if (!opts.external) targets = targets.filter((u) => new URL(u).origin === state.origin);
  targets = targets.slice(0, opts.maxLinks);
  const results = new Map([...sources.keys()].filter((u) => crawled.has(u)).map((u) => [u, crawled.get(u)]));
  let i = 0;
  const worker = async () => { while (i < targets.length) { const u = targets[i++]; results.set(u, await probe(ctx, u)); } };
  await Promise.all(Array.from({ length: 6 }, worker));
  for (const [u, st] of results) {
    const dead = typeof st === 'number' ? (st === 404 || st === 410 || st >= 500) : /ENOTFOUND|NAME_NOT_RESOLVED|ECONNREFUSED|certificate|CERT_/i.test(String(st));
    if (!dead) continue;
    const internal = new URL(u).origin === state.origin;
    const label = typeof st === 'number' ? 'HTTP ' + st : st;
    for (const src of sources.get(u)) add(internal ? 'broken-link-internal' : 'broken-link-external', src, `→ ${u} (${label})`.slice(0, 220));
  }
  return results.size;
}

// ---------- wording + output ----------
// Sorts findings, numbers them and resolves the client-facing text for each requested language.
// Findings added by hand to findings.json keep their own "text" (English is the fallback).
function applyWording(findings, langs) {
  const axeDir = path.join(path.dirname(require.resolve('axe-core/axe.min.js')), 'locales');
  const axeLocale = {};
  for (const lang of langs) {
    const file = path.join(axeDir, lang + '.json');
    axeLocale[lang] = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')).rules || {}) : {};
  }
  findings.sort((a, b) => SEV_ORDER[a.sev] - SEV_ORDER[b.sev] || CAT_ORDER.indexOf(a.cat) - CAT_ORDER.indexOf(b.cat) || b.instances.length - a.instances.length);
  findings.forEach((f, i) => {
    f.id = 'QA-' + String(i + 1).padStart(3, '0');
    const prev = f.text || {};
    f.text = {};
    for (const lang of langs) {
      if (RULES[f.rule]) f.text[lang] = { title: RULES[f.rule].t[lang], fix: RULES[f.rule].f[lang] };
      else if (f.axeId) {
        const title = (lang === 'ar' ? A11Y_AR[f.axeId] : axeLocale[lang][f.axeId]?.help) || f.axeHelp;
        f.text[lang] = { title, fix: `${A11Y_FIX[lang]} ${f.helpUrl}` };
      } else f.text[lang] = prev[lang] || prev.en || { title: f.rule, fix: '' };
    }
  });
  return findings;
}

async function writeOutputs(data, opts, outDir, browser) {
  await fs.mkdir(outDir, { recursive: true });
  const { shots, ...rest } = data;
  await fs.writeFile(path.join(outDir, 'findings.json'), JSON.stringify(rest, null, 1), 'utf8');
  await fs.writeFile(path.join(outDir, 'shots.json'), JSON.stringify(shots || []), 'utf8');
  const csvCell = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const l0 = opts.langs[0];
  const csv = [['id', 'severity', 'area', 'issue', 'occurrences', 'first_location', 'suggested_fix'].join(',')]
    .concat(data.findings.map((f) => [f.id, f.sev, f.cat, f.text[l0].title, f.instances.length, f.instances[0]?.url, f.text[l0].fix].map(csvCell).join(',')));
  await fs.writeFile(path.join(outDir, 'findings.csv'), '﻿' + csv.join('\r\n'), 'utf8');
  for (const lang of opts.langs) {
    const file = path.join(outDir, opts.langs.length > 1 ? `report.${lang}.html` : 'report.html');
    await fs.writeFile(file, renderReport(data, lang), 'utf8');
    if (opts.pdf) {
      const pg = await browser.newPage();
      await pg.goto(pathToFileURL(file).href);
      await pg.pdf({ path: file.replace(/\.html$/, '.pdf'), format: 'A4', printBackground: true, margin: { top: '14mm', bottom: '14mm', left: '12mm', right: '12mm' } });
      await pg.close();
    }
  }
}

function printSummary(data, outDir) {
  const c = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const f of data.findings) c[f.sev]++;
  console.log(`\nDone: ${data.pages.length} pages, ${data.meta.linksChecked} links, ${data.findings.length} findings ` +
    `(critical ${c.critical}, high ${c.high}, medium ${c.medium}, low ${c.low})`);
  console.log('Report: ' + outDir);
}

// ---------- main ----------
async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.from) {
    const dir = path.resolve(opts.from);
    const data = JSON.parse(await fs.readFile(path.join(dir, 'findings.json'), 'utf8'));
    const shotsFile = path.join(dir, 'shots.json');
    data.shots = existsSync(shotsFile) ? JSON.parse(await fs.readFile(shotsFile, 'utf8')) : [];
    if (opts.auditor) data.meta.auditor = opts.auditor;
    applyWording(data.findings, opts.langs);
    const browser = opts.pdf ? await chromium.launch() : null;
    await writeOutputs(data, opts, dir, browser);
    if (browser) await browser.close();
    printSummary(data, dir);
    return;
  }
  if (opts.help || !opts.url) { console.log(USAGE); process.exit(opts.help ? 0 : 1); }
  let start;
  try { start = new URL(opts.url); } catch { console.error('Invalid URL: ' + opts.url); process.exit(1); }
  if (!LOCAL_HOST.test(start.hostname) && !opts.authorized) {
    console.error(`Refusing to audit ${start.host} without --authorized.\nOnly audit sites you own or have the owner's permission to test.`);
    process.exit(2);
  }

  const baseDomain = start.hostname.split('.').slice(-2).join('.');
  const state = {
    origin: start.origin,
    sameSite: (x) => { try { const h = new URL(x).hostname; return h === start.hostname || h.endsWith('.' + baseDomain) || h === baseDomain; } catch { return false; } },
    axeSource: readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'),
    forms: [], formKeys: new Set(), shots: [], notes: [], hasFaviconLink: false, https: start.protocol === 'https:',
  };

  const browser = await chromium.launch();
  const desktop = await browser.newContext({ viewport: { width: 1366, height: 768 }, bypassCSP: true, locale: 'en-US' });
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, bypassCSP: true, locale: 'en-US',
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
  });
  await desktop.addInitScript(INIT);

  console.log(`Auditing ${start.origin} (up to ${opts.maxPages} pages)`);
  const queue = [norm(start.href)];
  const seen = new Set(queue);
  const pages = [];
  while (queue.length && pages.length < opts.maxPages) {
    const url = queue.shift();
    console.log(`  [${pages.length + 1}/${opts.maxPages}] ${url}`);
    const rec = await auditDesktop(desktop, url, pages.length === 0, state);
    if (rec.offsite) continue;
    if (rec.finalUrl !== url && pages.some((p) => p.finalUrl === rec.finalUrl)) continue; // redirect to a page already audited
    seen.add(rec.finalUrl);
    pages.push(rec);
    for (const href of rec.links) {
      let n; try { n = norm(href); } catch { continue; }
      const x = new URL(n);
      if (x.origin !== state.origin || seen.has(n) || SKIP_EXT.test(x.pathname) || SKIP_PATH.test(x.pathname + x.search)) continue;
      seen.add(n); queue.push(n);
    }
    await sleep(opts.delay);
  }

  console.log('  phone-size pass');
  for (const p of pages.filter((x) => x.metrics)) { await auditMobile(mobile, p.finalUrl, state); await sleep(opts.delay); }
  console.log('  site-level checks');
  await siteChecks(desktop, state);
  console.log('  checking links');
  const linksChecked = await checkLinks(desktop, state, pages, opts);

  const byTitle = new Map();
  for (const p of pages) if (p.title) byTitle.set(p.title, [...(byTitle.get(p.title) || []), p.finalUrl]);
  for (const [title, urls] of byTitle) if (urls.length > 1) for (const u of urls) add('duplicate-title', u, `“${title.slice(0, 80)}”`);

  const findings = applyWording([...store.values()], opts.langs);

  const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '').replace(/(\d{8})(\d{4})/, '$1-$2');
  const outDir = path.resolve(opts.out || path.join('audit-output', `${start.hostname}-${stamp}`));
  const meta = { origin: start.origin, host: start.host, date: new Date().toISOString().slice(0, 10), linksChecked, auditor: opts.auditor, sample: opts.sample, notes: state.notes };
  const data = { meta, findings, pages: pages.map(({ links, ...p }) => p), forms: state.forms, shots: state.shots };
  await writeOutputs(data, opts, outDir, desktop);
  await browser.close();
  printSummary(data, outDir);
  for (const n of state.notes) console.log('  note: ' + n);
}

main().catch((e) => { console.error(e); process.exit(1); });
