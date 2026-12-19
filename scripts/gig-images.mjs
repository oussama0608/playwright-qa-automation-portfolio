// Builds the marketplace cover images (1280x769) from the real sample report.
// Usage: node scripts/gig-images.mjs   ->  business/gig-images/{fiverr-en,khamsat-ar}.png
import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs/promises';
import path from 'node:path';

const OUT = path.resolve('business/gig-images');
const COPY = {
  en: { file: 'fiverr-en.png', dir: 'ltr', report: 'report.en.html',
    kicker: 'Website launch-readiness audit',
    title: 'Find the bugs before your visitors do',
    points: ['Broken links & JavaScript errors', 'Speed & mobile layout', 'Security basics & accessibility', 'Severity, location and fix for every issue'],
    foot: 'Report in English · Español · Français · العربية' },
  ar: { file: 'khamsat-ar.png', dir: 'rtl', report: 'report.ar.html',
    kicker: 'فحص جاهزية الموقع للإطلاق',
    title: 'اكتشف أخطاء موقعك قبل أن يكتشفها زوّارك',
    points: ['الروابط المعطّلة وأخطاء JavaScript', 'السرعة والتوافق مع الجوال', 'الأمان الأساسي وسهولة الوصول', 'لكل مشكلة: الأهمية والمكان والحل'],
    foot: 'التقرير بالعربية · English · Français · Español' },
};

const browser = await chromium.launch();
await fs.mkdir(OUT, { recursive: true });
for (const c of Object.values(COPY)) {
  // 1. shot of the real report summary
  const rp = await browser.newPage({ viewport: { width: 1000, height: 1100 } });
  await rp.goto(pathToFileURL(path.resolve('docs/sample-audit', c.report)).href);
  await rp.evaluate(() => document.querySelector('.banner')?.remove());
  const shot = (await rp.screenshot({ type: 'png' })).toString('base64');
  await rp.close();

  // 2. compose the cover
  const html = `<!doctype html><html dir="${c.dir}"><head><meta charset="utf-8"><style>
    *{box-sizing:border-box;margin:0}
    body{width:1280px;height:769px;overflow:hidden;font-family:"Segoe UI",Tahoma,Arial,sans-serif;
      background:linear-gradient(135deg,#0f2a6b 0%,#1f4fbf 60%,#2c6be0 100%);color:#fff;display:flex}
    .txt{flex:0 0 640px;padding:70px 56px;display:flex;flex-direction:column}
    .k{font-size:22px;letter-spacing:.06em;text-transform:uppercase;opacity:.8;font-weight:600}
    h1{font-size:${c.dir === 'rtl' ? 50 : 54}px;line-height:1.15;margin:18px 0 34px;font-weight:800}
    ul{list-style:none;padding:0;font-size:25px;line-height:1.35}
    li{margin-bottom:16px;display:flex;gap:14px;align-items:flex-start}
    li:before{content:"✓";flex:0 0 34px;height:34px;border-radius:50%;background:#3ecf8e;color:#0f2a6b;
      font-weight:900;font-size:20px;display:flex;align-items:center;justify-content:center;margin-top:1px}
    .f{margin-top:auto;font-size:19px;opacity:.85}
    .img{flex:1;position:relative}
    .img{overflow:hidden}
    .img img{position:absolute;top:60px;${c.dir === 'rtl' ? 'left:-20px' : 'right:-40px'};width:${c.dir === 'rtl' ? 620 : 640}px;border-radius:12px;
      box-shadow:0 30px 60px rgba(0,0,0,.45);transform:rotate(${c.dir === 'rtl' ? 2 : -2}deg)}
  </style></head><body>
    <div class="txt"><div class="k">${c.kicker}</div><h1>${c.title}</h1>
      <ul>${c.points.map((p) => `<li>${p}</li>`).join('')}</ul><div class="f">${c.foot}</div></div>
    <div class="img"><img src="data:image/png;base64,${shot}"></div>
  </body></html>`;
  const p = await browser.newPage({ viewport: { width: 1280, height: 769 } });
  await p.setContent(html);
  await p.screenshot({ path: path.join(OUT, c.file) });
  await p.close();
  console.log('wrote', path.join(OUT, c.file));
}
await browser.close();
