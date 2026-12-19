# Launch-readiness audit

A command-line audit that crawls a website in a real browser and writes a client-ready report: what is broken, where, how serious it is, and how to fix it. Reports are available in **English, Spanish, French and Arabic** (right-to-left layout included).

Sample output (public practice site, not a client): [English](../docs/sample-audit/report.en.pdf) · [Español](../docs/sample-audit/report.es.pdf) · [Français](../docs/sample-audit/report.fr.pdf) · [العربية](../docs/sample-audit/report.ar.pdf)

## What it checks

| Area | Checks |
|---|---|
| Functionality and links | Pages that fail to load, uncaught JavaScript errors, console errors, failed requests (4xx/5xx), broken internal and external links, broken images, soft 404s |
| Mobile | Missing viewport tag, sideways scrolling at phone width (with the offending element), tap targets that are too small |
| Speed | Server response (TTFB), main content render (LCP), layout shift (CLS), page weight, oversized images, uncompressed text files |
| Security (passive) | HTTPS and HTTP→HTTPS redirect, mixed content, CSP, HSTS, clickjacking protection, `nosniff`, Referrer-Policy, cookie flags, version disclosure, forms posting over HTTP |
| Search and sharing | Titles, duplicate titles, meta descriptions, H1 structure, `lang`, `noindex` left on, robots.txt, sitemap.xml, Open Graph tags, favicon |
| Accessibility | axe-core against WCAG 2.1 A and AA |

## Usage

```bash
npm run audit -- https://example.com --authorized --lang en,ar --pdf --auditor "Your Name"
```

| Option | Purpose |
|---|---|
| `--authorized` | Required for anything other than `localhost`. Confirms you own the site or have the owner's permission. |
| `--max-pages <n>` | Pages to crawl from the start URL (default 12) |
| `--lang <list>` | `en`, `es`, `fr`, `ar`; comma-separated to produce several reports from one crawl |
| `--pdf` | Also export each report as an A4 PDF |
| `--auditor <name>` | Name shown as "Prepared by" |
| `--no-external` | Skip links that point to other sites |
| `--out <dir>` | Output folder (default `audit-output/<host>-<timestamp>`, git-ignored) |
| `--from <dir>` | Re-render the reports from an earlier run without crawling again |

Output: `report.<lang>.html` (single self-contained file), `report.<lang>.pdf`, `findings.json`, `findings.csv`, `shots.json`.

## Delivery workflow

1. **Crawl:** run the audit against the client's site.
2. **Review:** open `findings.json`, remove false positives, merge findings with the same root cause, and add anything found by hand. A manual finding looks like this:
   ```json
   { "rule": "manual:checkout-total", "cat": "functional", "sev": "high",
     "text": { "en": { "title": "Cart total ignores the discount code", "fix": "Recalculate the total after the code is applied." } },
     "instances": [{ "url": "https://example.com/cart", "detail": "Code SAVE10: total stays at 49.00" }] }
   ```
3. **Re-render:** `npm run audit -- --from <output folder> --lang en --pdf` rebuilds the reports from the edited file.
4. **Re-test:** after the client's fixes, run the audit again and compare against the first `findings.csv`.

## What it deliberately does not do

- It does not submit forms, log in, pay, or change any data. Those flows are tested by hand or with scripted Playwright tests, using test accounts the client provides.
- It sends no attack traffic. The security section only reads what the server already sends to every visitor.
- It measures speed in a lab, from one location, in a single run. The numbers are for comparing pages and spotting outliers.
- It crawls Chromium only. Firefox and WebKit are covered in a separate cross-browser pass (`npx playwright install firefox webkit`).

Only audit sites you own or have written permission to test.
