// Renders the audit data as one self-contained HTML file (inline CSS, embedded screenshots).
import { CAT_ORDER } from './rules.mjs';

const S = {
  title: { en: 'Website Launch-Readiness Audit', es: 'Auditoría de preparación para el lanzamiento', fr: 'Audit de préparation au lancement', ar: 'تقرير فحص جاهزية الموقع للإطلاق' },
  subtitle: { en: 'Functionality, links, speed, mobile, security and accessibility', es: 'Funcionalidad, enlaces, velocidad, móvil, seguridad y accesibilidad', fr: 'Fonctionnement, liens, vitesse, mobile, sécurité et accessibilité', ar: 'الوظائف والروابط والسرعة والتوافق مع الجوال والأمان وسهولة الوصول' },
  sample: { en: 'Sample report. The target is a public practice site built for software-testing exercises, not a client.', es: 'Informe de muestra. El sitio analizado es un sitio público de prácticas creado para ejercicios de testing, no un cliente.', fr: "Rapport d'exemple. Le site analysé est un site public d'entraînement conçu pour des exercices de test, pas un client.", ar: 'تقرير نموذجي. الموقع المفحوص موقع تدريبي عام مخصَّص لتمارين اختبار البرمجيات وليس موقع عميل.' },
  target: { en: 'Site', es: 'Sitio', fr: 'Site', ar: 'الموقع' },
  date: { en: 'Date', es: 'Fecha', fr: 'Date', ar: 'التاريخ' },
  pagesCrawled: { en: 'Pages reviewed', es: 'Páginas revisadas', fr: 'Pages analysées', ar: 'الصفحات المفحوصة' },
  linksChecked: { en: 'Links checked', es: 'Enlaces comprobados', fr: 'Liens vérifiés', ar: 'الروابط المفحوصة' },
  auditor: { en: 'Prepared by', es: 'Elaborado por', fr: 'Préparé par', ar: 'إعداد' },
  summary: { en: 'Summary', es: 'Resumen', fr: 'Synthèse', ar: 'الملخص' },
  verdictBlock: { en: '{n} issue(s) of high or critical severity should be fixed before launch.', es: '{n} problema(s) de gravedad alta o crítica deberían corregirse antes del lanzamiento.', fr: '{n} problème(s) de gravité élevée ou critique sont à corriger avant le lancement.', ar: 'يجب إصلاح {n} مشكلة بأهمية عالية أو حرجة قبل الإطلاق.' },
  verdictOk: { en: 'The automated checks found no high-severity issue.', es: 'Las comprobaciones automáticas no han encontrado problemas de gravedad alta.', fr: "Les contrôles automatisés n'ont trouvé aucun problème de gravité élevée.", ar: 'لم تكشف الفحوص الآلية أي مشكلة بأهمية عالية.' },
  total: { en: 'issues in total', es: 'problemas en total', fr: 'problèmes au total', ar: 'مشكلة إجمالًا' },
  sev: {
    critical: { en: 'Critical', es: 'Crítica', fr: 'Critique', ar: 'حرجة' },
    high: { en: 'High', es: 'Alta', fr: 'Élevée', ar: 'عالية' },
    medium: { en: 'Medium', es: 'Media', fr: 'Moyenne', ar: 'متوسطة' },
    low: { en: 'Low', es: 'Baja', fr: 'Faible', ar: 'منخفضة' },
  },
  cat: {
    functional: { en: 'Functionality and links', es: 'Funcionalidad y enlaces', fr: 'Fonctionnement et liens', ar: 'الوظائف والروابط' },
    mobile: { en: 'Mobile', es: 'Móvil', fr: 'Mobile', ar: 'التوافق مع الجوال' },
    performance: { en: 'Speed', es: 'Velocidad', fr: 'Vitesse', ar: 'الأداء والسرعة' },
    security: { en: 'Security (passive checks)', es: 'Seguridad (comprobaciones pasivas)', fr: 'Sécurité (contrôles passifs)', ar: 'الأمان (فحوص غير تدخّلية)' },
    seo: { en: 'Search and sharing', es: 'Buscadores y redes sociales', fr: 'Référencement et partage', ar: 'محركات البحث والمشاركة' },
    a11y: { en: 'Accessibility (WCAG 2.1 AA)', es: 'Accesibilidad (WCAG 2.1 AA)', fr: 'Accessibilité (WCAG 2.1 AA)', ar: 'سهولة الوصول (WCAG 2.1 AA)' },
  },
  top: { en: 'Fix these first', es: 'Corrige esto primero', fr: 'À corriger en priorité', ar: 'أصلح هذه أولًا' },
  findings: { en: 'All findings', es: 'Todos los hallazgos', fr: 'Tous les constats', ar: 'جميع المشكلات المكتشفة' },
  colSev: { en: 'Severity', es: 'Gravedad', fr: 'Gravité', ar: 'الأهمية' },
  colIssue: { en: 'Issue', es: 'Problema', fr: 'Problème', ar: 'المشكلة' },
  colArea: { en: 'Area', es: 'Área', fr: 'Domaine', ar: 'المجال' },
  colCount: { en: 'Occurrences', es: 'Apariciones', fr: 'Occurrences', ar: 'عدد المرات' },
  where: { en: 'Where', es: 'Dónde', fr: 'Où', ar: 'مكان المشكلة' },
  fix: { en: 'Suggested fix', es: 'Solución propuesta', fr: 'Correction proposée', ar: 'الحل المقترح' },
  more: { en: '+{n} more', es: '+{n} más', fr: '+{n} de plus', ar: '+{n} أخرى' },
  perf: { en: 'Speed measurements per page', es: 'Mediciones de velocidad por página', fr: 'Mesures de vitesse par page', ar: 'قياسات السرعة لكل صفحة' },
  perfNote: { en: 'Lab measurements from a single run on a desktop connection. Use them to compare pages and spot outliers, not as absolute values.', es: 'Mediciones de laboratorio en una sola ejecución con conexión de escritorio. Sirven para comparar páginas y detectar valores atípicos, no como valores absolutos.', fr: 'Mesures de laboratoire sur une seule exécution, connexion de bureau. Utiles pour comparer les pages et repérer les écarts, pas comme valeurs absolues.', ar: 'قياسات مخبرية من تشغيل واحد باتصال مكتبي. تفيد في مقارنة الصفحات واكتشاف القيم الشاذة لا كقيم مطلقة.' },
  page: { en: 'Page', es: 'Página', fr: 'Page', ar: 'الصفحة' },
  status: { en: 'Status', es: 'Estado', fr: 'Statut', ar: 'الحالة' },
  ttfb: { en: 'Server response', es: 'Respuesta del servidor', fr: 'Réponse serveur', ar: 'استجابة الخادم' },
  lcp: { en: 'Main content (LCP)', es: 'Contenido principal (LCP)', fr: 'Contenu principal (LCP)', ar: 'المحتوى الرئيسي (LCP)' },
  cls: { en: 'Layout shift (CLS)', es: 'Salto de diseño (CLS)', fr: 'Décalage (CLS)', ar: 'تحرك العناصر (CLS)' },
  weight: { en: 'Weight', es: 'Peso', fr: 'Poids', ar: 'الحجم' },
  requests: { en: 'Requests', es: 'Peticiones', fr: 'Requêtes', ar: 'الطلبات' },
  forms: { en: 'Forms found', es: 'Formularios encontrados', fr: 'Formulaires détectés', ar: 'النماذج المكتشفة' },
  formsNote: { en: 'Listed for the hands-on functional pass. This automated pass does not submit forms.', es: 'Listados para la fase funcional manual. Esta fase automática no envía formularios.', fr: 'Listés pour la passe fonctionnelle manuelle. Cette passe automatisée ne soumet aucun formulaire.', ar: 'مُدرجة لمرحلة الفحص الوظيفي اليدوي. هذه المرحلة الآلية لا ترسل أي نموذج.' },
  fields: { en: 'Fields', es: 'Campos', fr: 'Champs', ar: 'الحقول' },
  shots: { en: 'Screenshots', es: 'Capturas de pantalla', fr: "Captures d'écran", ar: 'لقطات الشاشة' },
  desktop: { en: 'Desktop', es: 'Escritorio', fr: 'Ordinateur', ar: 'سطح المكتب' },
  mobile: { en: 'Phone', es: 'Móvil', fr: 'Téléphone', ar: 'الجوال' },
  scope: { en: 'Scope and method', es: 'Alcance y método', fr: 'Périmètre et méthode', ar: 'نطاق الفحص ومنهجيته' },
  did: {
    en: ['Each page was loaded in a real browser (Chromium) at desktop and phone size, recording errors, failed requests and timings.', 'Every link found on those pages was checked, internal and external.', 'Security headers, cookies and the HTTPS setup were inspected without sending any attack traffic.', 'Accessibility was tested with the axe-core engine against WCAG 2.1 A and AA rules.'],
    es: ['Cada página se cargó en un navegador real (Chromium) en tamaño de escritorio y de móvil, registrando errores, peticiones fallidas y tiempos.', 'Se comprobaron todos los enlaces encontrados en esas páginas, internos y externos.', 'Se inspeccionaron las cabeceras de seguridad, las cookies y la configuración HTTPS sin enviar tráfico de ataque.', 'La accesibilidad se probó con el motor axe-core frente a las reglas WCAG 2.1 A y AA.'],
    fr: ["Chaque page a été chargée dans un vrai navigateur (Chromium) en taille ordinateur et téléphone, en relevant erreurs, requêtes en échec et temps de chargement.", 'Tous les liens trouvés sur ces pages ont été vérifiés, internes et externes.', "Les en-têtes de sécurité, les cookies et la configuration HTTPS ont été inspectés sans envoyer de trafic d'attaque.", "L'accessibilité a été testée avec le moteur axe-core sur les règles WCAG 2.1 A et AA."],
    ar: ['حُمِّلت كل صفحة في متصفح حقيقي (Chromium) بمقاس سطح المكتب ومقاس الجوال مع تسجيل الأخطاء والطلبات الفاشلة وأزمنة التحميل.', 'فُحصت جميع الروابط الموجودة في تلك الصفحات، الداخلية والخارجية.', 'فُحصت ترويسات الأمان والكوكيز وإعداد HTTPS دون إرسال أي حركة هجومية.', 'اختُبرت سهولة الوصول بمحرك axe-core وفق قواعد WCAG 2.1 بمستويَي A و AA.'],
  },
  notDone: { en: 'Not covered by this pass', es: 'No cubierto en esta fase', fr: 'Non couvert par cette passe', ar: 'ما لا تشمله هذه المرحلة' },
  not: {
    en: ['Forms, logins, payments and other flows that change data were not submitted. They belong to the hands-on functional pass with test accounts.', 'Rendering in Firefox and Safari is checked in the cross-browser pass.', 'No intrusive security testing was performed.'],
    es: ['No se enviaron formularios, inicios de sesión, pagos ni otros flujos que modifican datos. Corresponden a la fase funcional manual con cuentas de prueba.', 'El renderizado en Firefox y Safari se comprueba en la fase multinavegador.', 'No se realizaron pruebas de seguridad intrusivas.'],
    fr: ["Les formulaires, connexions, paiements et autres parcours modifiant des données n'ont pas été soumis. Ils relèvent de la passe fonctionnelle manuelle avec des comptes de test.", 'Le rendu sous Firefox et Safari est vérifié lors de la passe multi-navigateurs.', "Aucun test de sécurité intrusif n'a été réalisé."],
    ar: ['لم تُرسَل النماذج ولا عمليات تسجيل الدخول أو الدفع أو أي مسار يغيّر البيانات؛ فهي ضمن مرحلة الفحص الوظيفي اليدوي بحسابات تجريبية.', 'العرض على Firefox و Safari يُفحص في مرحلة التوافق بين المتصفحات.', 'لم يُجرَ أي اختبار أمني تدخّلي.'],
  },
  next: { en: 'Next steps', es: 'Siguientes pasos', fr: 'Prochaines étapes', ar: 'الخطوات التالية' },
  nextItems: {
    en: ['Fix the critical and high items first, then the medium ones.', 'Send the updated site for a re-test; every item in this report is checked again.', 'Hands-on functional pass on forms and key user journeys before launch.'],
    es: ['Corrige primero los puntos críticos y altos; después los medios.', 'Envía el sitio actualizado para una nueva comprobación; se revisa otra vez cada punto de este informe.', 'Fase funcional manual sobre formularios y recorridos clave antes del lanzamiento.'],
    fr: ["Corrigez d'abord les points critiques et élevés, puis les moyens.", 'Envoyez le site mis à jour pour un nouveau contrôle ; chaque point de ce rapport est revérifié.', 'Passe fonctionnelle manuelle sur les formulaires et parcours clés avant le lancement.'],
    ar: ['أصلح أولًا المشكلات الحرجة والعالية ثم المتوسطة.', 'أرسل الموقع بعد التعديل لإعادة الفحص؛ يُراجَع كل بند في هذا التقرير من جديد.', 'فحص وظيفي يدوي للنماذج ومسارات المستخدم الأساسية قبل الإطلاق.'],
  },
  none: { en: 'No issues found.', es: 'No se han encontrado problemas.', fr: 'Aucun problème détecté.', ar: 'لم تُكتشف أي مشكلة.' },
  tool: { en: 'Automated audit toolkit: Playwright + axe-core.', es: 'Herramientas de auditoría automatizada: Playwright + axe-core.', fr: "Outils d'audit automatisé : Playwright + axe-core.", ar: 'أدوات الفحص الآلي: Playwright + axe-core.' },
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const code = (s) => `<code dir="ltr">${esc(s)}</code>`;
const fmtMs = (v) => (v == null || v === 0 ? '–' : v >= 1000 ? (v / 1000).toFixed(1) + ' s' : v + ' ms');
const fmtKb = (b) => (b == null ? '–' : b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.round(b / 1024) + ' KB');

// Wording is resolved by the auditor (site-audit.mjs) so the same data renders in any language.
const findingText = (f, lang) => f.text[lang];

export function renderReport(data, lang) {
  const L = (k) => (S[k] && S[k][lang]) ?? k;
  const rtl = lang === 'ar';
  const { meta, findings, pages, forms, shots } = data;
  const counts = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const f of findings) counts[f.sev]++;
  const blocking = counts.critical + counts.high;
  const chip = (sev) => `<span class="chip ${sev}">${esc(S.sev[sev][lang])}</span>`;
  const path = (u) => { try { const x = new URL(u); return x.origin === meta.origin ? (x.pathname + x.search || '/') : u; } catch { return u; } };

  const summaryRows = findings.map((f) => {
    const t = findingText(f, lang);
    return `<tr><td class="nowrap"><a href="#${f.id}">${f.id}</a></td><td>${chip(f.sev)}</td><td>${esc(t.title)}</td><td>${esc(S.cat[f.cat][lang])}</td><td class="num">${f.instances.length}</td></tr>`;
  }).join('');

  const details = CAT_ORDER.map((cat) => {
    const list = findings.filter((f) => f.cat === cat);
    if (!list.length) return '';
    const items = list.map((f) => {
      const t = findingText(f, lang);
      const shown = f.instances.slice(0, 6).map((i) => `<li>${code(path(i.url))}${i.detail ? ` <span class="detail" dir="ltr">${esc(i.detail)}</span>` : ''}</li>`).join('');
      const extra = f.instances.length > 6 ? `<li class="muted">${esc(S.more[lang].replace('{n}', f.instances.length - 6))}</li>` : '';
      return `<article class="finding" id="${f.id}">
        <h4><span class="fid">${f.id}</span> ${chip(f.sev)} ${esc(t.title)}</h4>
        <div class="cols"><div><h5>${esc(L('where'))}</h5><ul class="where">${shown}${extra}</ul></div>
        <div><h5>${esc(L('fix'))}</h5><p>${esc(t.fix)}</p></div></div></article>`;
    }).join('');
    return `<h3>${esc(S.cat[cat][lang])}</h3>${items}`;
  }).join('');

  const top = findings.slice(0, 5).map((f) => `<li>${chip(f.sev)} <a href="#${f.id}">${esc(findingText(f, lang).title)}</a> <span class="muted">(${f.instances.length})</span></li>`).join('');

  const perfRows = pages.filter((p) => p.metrics).map((p) => `<tr><td>${code(path(p.finalUrl))}</td><td class="num">${esc(p.status)}</td><td class="num">${fmtMs(p.metrics.ttfb)}</td><td class="num">${fmtMs(p.metrics.lcp)}</td><td class="num">${p.metrics.cls ?? '–'}</td><td class="num">${fmtKb(p.metrics.bytes)}</td><td class="num">${p.metrics.requests ?? '–'}</td></tr>`).join('');

  const formRows = forms.map((f) => `<tr><td>${code(path(f.page))}</td><td>${code((f.method || '').toUpperCase() + ' ' + path(f.action))}</td><td dir="ltr">${esc(f.fields.join(', ') || '–')}</td></tr>`).join('');

  const fig = (s) => `<figure><img alt="" src="data:image/jpeg;base64,${s.b64}"><figcaption>${esc(L(s.kind))} · ${code(path(s.url))}</figcaption></figure>`;
  const shotGroup = (kind) => { const list = shots.filter((s) => s.kind === kind); return list.length ? `<div class="shots ${kind}">${list.map(fig).join('')}</div>` : ''; };

  return `<!doctype html>
<html lang="${lang}" dir="${rtl ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(L('title'))} – ${esc(meta.host)}</title>
<style>
  :root { --ink:#1a2233; --muted:#5b6578; --line:#dfe3ea; --bg:#f6f7f9; --accent:#1f4fbf; }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--ink); font:15px/1.55 "Segoe UI", Tahoma, Arial, sans-serif; }
  main { max-width: 980px; margin: 0 auto; padding: 32px 24px 64px; background:#fff; }
  h1 { font-size: 28px; margin: 0 0 4px; line-height:1.25; }
  h2 { font-size: 20px; margin: 40px 0 12px; padding-bottom: 6px; border-bottom: 2px solid var(--ink); }
  h3 { font-size: 16px; margin: 28px 0 10px; color: var(--accent); }
  h4 { font-size: 15px; margin: 0 0 10px; }
  h5 { font-size: 12px; margin: 0 0 4px; color: var(--muted); text-transform: uppercase; letter-spacing: .04em; }
  p { margin: 0 0 10px; }
  a { color: var(--accent); text-decoration: none; }
  .sub, .muted { color: var(--muted); }
  .banner { background:#fff7e0; border:1px solid #f0d58a; padding:10px 14px; border-radius:6px; margin:16px 0; font-size:14px; }
  .meta { display:grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 8px 24px; margin: 18px 0 0; padding: 14px 16px; border:1px solid var(--line); border-radius:6px; }
  .meta div span { display:block; font-size:12px; color:var(--muted); }
  .meta div:first-child { grid-column: span 2; } .meta code { word-break: normal; overflow-wrap: anywhere; }
  .cards { display:grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 14px 0; }
  .card { border:1px solid var(--line); border-radius:6px; padding: 12px 14px; }
  .card b { display:block; font-size: 28px; line-height:1.1; }
  .card.critical { border-top:4px solid #a11212; } .card.high { border-top:4px solid #d9580d; }
  .card.medium { border-top:4px solid #c79a06; } .card.low { border-top:4px solid #7a8496; }
  .verdict { font-size:16px; font-weight:600; margin: 14px 0; padding: 12px 14px; border-radius:6px; }
  .verdict.bad { background:#fdecea; border:1px solid #f3b9b3; } .verdict.ok { background:#e9f7ee; border:1px solid #a9dcb9; }
  .chip { display:inline-block; font-size:11px; font-weight:700; padding:2px 8px; border-radius:10px; white-space:nowrap; }
  .chip.critical { background:#a11212; color:#fff; } .chip.high { background:#fde3d2; color:#9a3a05; }
  .chip.medium { background:#fdf1c4; color:#7a5c00; } .chip.low { background:#e8ebf0; color:#48505f; }
  table { width:100%; border-collapse: collapse; margin: 8px 0 16px; font-size: 14px; }
  th, td { text-align: start; padding: 7px 8px; border-bottom: 1px solid var(--line); vertical-align: top; }
  th { font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing:.04em; border-bottom: 2px solid var(--line); }
  td.num, th.num { text-align: end; white-space: nowrap; } .nowrap { white-space: nowrap; }
  code { font: 12.5px Consolas, "Courier New", monospace; background:#f1f3f6; padding:1px 5px; border-radius:4px; word-break: break-all; unicode-bidi: embed; }
  .finding { border:1px solid var(--line); border-radius:6px; padding: 14px 16px; margin: 0 0 12px; break-inside: avoid; }
  .fid { color: var(--muted); font-weight: 600; margin-inline-end: 4px; }
  .cols { display:grid; grid-template-columns: 1.2fr 1fr; gap: 20px; }
  ul { margin: 0 0 10px; padding-inline-start: 20px; } ul.where { list-style: none; padding: 0; } ul.where li { margin-bottom: 4px; }
  .detail { color: var(--muted); font-size: 13px; word-break: break-word; }
  ol.top { padding-inline-start: 22px; } ol.top li { margin-bottom: 6px; }
  .shots { display:grid; gap: 14px; align-items:start; margin-bottom: 14px; }
  .shots.desktop { grid-template-columns: repeat(3, 1fr); } .shots.mobile { grid-template-columns: repeat(3, 190px); }
  figure { margin:0; border:1px solid var(--line); border-radius:6px; overflow:hidden; break-inside: avoid; }
  figure img { display:block; width:100%; }
  figcaption { font-size:12px; color:var(--muted); padding:6px 8px; border-top:1px solid var(--line); }
  footer { margin-top: 40px; font-size: 12px; color: var(--muted); border-top:1px solid var(--line); padding-top: 12px; }
  @media (max-width: 700px) { .cards { grid-template-columns: repeat(2, 1fr); } .cols { grid-template-columns: 1fr; } main { padding: 20px 16px 48px; }
    .shots.desktop { grid-template-columns: 1fr; } .shots.mobile { grid-template-columns: repeat(2, 1fr); } .meta div:first-child { grid-column: auto; } }
  @media print { body { background:#fff; } main { max-width:none; padding:0; } h2 { break-after: avoid; } a { color: inherit; } }
</style>
</head>
<body><main>
  <h1>${esc(L('title'))}</h1>
  <div class="sub">${esc(L('subtitle'))}</div>
  ${meta.sample ? `<div class="banner">${esc(L('sample'))}</div>` : ''}
  <div class="meta">
    <div><span>${esc(L('target'))}</span>${code(meta.origin)}</div>
    <div><span>${esc(L('date'))}</span>${esc(meta.date)}</div>
    <div><span>${esc(L('pagesCrawled'))}</span>${pages.length}</div>
    <div><span>${esc(L('linksChecked'))}</span>${meta.linksChecked}</div>
    ${meta.auditor ? `<div><span>${esc(L('auditor'))}</span>${esc(meta.auditor)}</div>` : ''}
  </div>

  <h2>${esc(L('summary'))}</h2>
  <div class="verdict ${blocking ? 'bad' : 'ok'}">${esc(blocking ? S.verdictBlock[lang].replace('{n}', blocking) : L('verdictOk'))}</div>
  <div class="cards">${['critical', 'high', 'medium', 'low'].map((s) => `<div class="card ${s}"><b>${counts[s]}</b>${esc(S.sev[s][lang])}</div>`).join('')}</div>
  <p class="muted">${findings.length} ${esc(L('total'))}</p>
  ${findings.length ? `<h3>${esc(L('top'))}</h3><ol class="top">${top}</ol>` : ''}

  <h2>${esc(L('findings'))}</h2>
  ${findings.length ? `<table><thead><tr><th>ID</th><th>${esc(L('colSev'))}</th><th>${esc(L('colIssue'))}</th><th>${esc(L('colArea'))}</th><th class="num">${esc(L('colCount'))}</th></tr></thead><tbody>${summaryRows}</tbody></table>${details}` : `<p>${esc(L('none'))}</p>`}

  <h2>${esc(L('perf'))}</h2>
  <p class="muted">${esc(L('perfNote'))}</p>
  <table><thead><tr><th>${esc(L('page'))}</th><th class="num">${esc(L('status'))}</th><th class="num">${esc(L('ttfb'))}</th><th class="num">${esc(L('lcp'))}</th><th class="num">${esc(L('cls'))}</th><th class="num">${esc(L('weight'))}</th><th class="num">${esc(L('requests'))}</th></tr></thead><tbody>${perfRows}</tbody></table>

  ${forms.length ? `<h2>${esc(L('forms'))}</h2><p class="muted">${esc(L('formsNote'))}</p><table><thead><tr><th>${esc(L('page'))}</th><th>Action</th><th>${esc(L('fields'))}</th></tr></thead><tbody>${formRows}</tbody></table>` : ''}

  ${shots.length ? `<h2>${esc(L('shots'))}</h2>${shotGroup('desktop')}${shotGroup('mobile')}` : ''}

  <h2>${esc(L('scope'))}</h2>
  <ul>${S.did[lang].map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
  <h3>${esc(L('notDone'))}</h3>
  <ul>${S.not[lang].map((x) => `<li>${esc(x)}</li>`).join('')}</ul>

  <h2>${esc(L('next'))}</h2>
  <ol>${S.nextItems[lang].map((x) => `<li>${esc(x)}</li>`).join('')}</ol>

  <footer>${esc(L('tool'))}</footer>
</main></body></html>`;
}
