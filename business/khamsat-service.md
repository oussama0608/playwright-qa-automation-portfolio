# Khamsat: servicio de auditoría antes del lanzamiento (texto listo para pegar)

Khamsat es la plataforma de servicios fijos del mismo grupo que Mostaql: el cliente compra el servicio publicado, sin pujas. **Comprueba en el formulario los límites actuales** (precio base, número de mejoras, tamaño de imagen); los he dejado conservadores.

- **Categoría:** برمجة، تطوير المواقع والتطبيقات ← اختبار المواقع والتطبيقات (o la más cercana que ofrezca el formulario)
- **Imagen:** `business/gig-images/khamsat-ar.png`
- **Adjunto / galería:** `docs/sample-audit/report.ar.pdf`

## العنوان

```
سأفحص موقعك قبل الإطلاق وأسلمك تقريرا مفصلا بالأخطاء وحلولها
```

## وصف الخدمة

```
موقعك يعمل جيدًا على جهازك، لكن هل يعمل كما يجب عند زوّارك؟

أفحص موقعك في متصفح حقيقي بمقاس سطح المكتب والجوال، وأسلّمك تقريرًا واحدًا واضحًا (PDF) فيه كل مشكلة برقمها ودرجة أهميتها ومكانها بالضبط (الصفحة والعنصر) والحل المقترح، لتصلحها بنفسك أو يصلحها مبرمجك.

ما يشمله الفحص:
- الروابط: كل الروابط الداخلية والخارجية، والصفحات والصور التي لا تُحمَّل.
- الأخطاء البرمجية: أخطاء JavaScript وأخطاء الكونسول والطلبات الفاشلة.
- السرعة: زمن استجابة الخادم، سرعة ظهور المحتوى، الصفحات والصور الثقيلة.
- الجوال: التمرير الأفقي، العناصر الصغيرة على اللمس، وسم viewport.
- الأمان الأساسي: HTTPS، ترويسات الأمان، الكوكيز، المحتوى المختلط (فحص غير تدخّلي لا يؤثر على موقعك).
- محركات البحث والمشاركة: العناوين، الوصف، robots.txt، sitemap، معاينة الروابط على واتساب والشبكات الاجتماعية.
- سهولة الوصول وفق معايير WCAG 2.1.

السعر الأساسي يشمل فحص حتى 10 صفحات وتقريرًا بالعربية. يمكنك إضافة الفحص اليدوي للنماذج، وإعادة الفحص بعد التعديلات، أو تقرير بلغة أخرى من التطويرات.

اطّلع على نموذج تقرير حقيقي في معرض الأعمال قبل الشراء.

أنا مطوّر Full-Stack متخصص في اختبار المواقع وأتمتة الفحص باستخدام Playwright، لذلك أحدّد السبب التقني لكل مشكلة وليس مجرد وصفها.
```

## السعر والتطويرات

| | السعر | المدة الإضافية |
|---|---|---|
| **الخدمة الأساسية:** فحص آلي حتى 10 صفحات + تقرير PDF بالعربية | 25 $ | 2 أيام |
| فحص يدوي للنماذج ومسارات المستخدم الأساسية (تسجيل، تواصل، سلة) | +20 $ | +1 يوم |
| إعادة الفحص بعد تعديلاتك وتحديث التقرير | +15 $ | +1 يوم |
| فحص التوافق مع Firefox و Safari | +15 $ | +1 يوم |
| كل 15 صفحة إضافية | +15 $ | +1 يوم |
| تقرير إضافي بالإنجليزية أو الفرنسية أو الإسبانية | +10 $ | — |
| تسليم سريع خلال 24 ساعة | +15 $ | −1 يوم |

Por qué 25 $ y no 49 $: en Khamsat los precios son más bajos y lo primero es conseguir valoraciones. Neto tras la comisión (20 % según el kit; compruébalo): **20 $** por ~1,5 h. Con mejoras, un pedido típico (base + formularios + re-test) son 60 $ → 48 $ netos por ~3,5 h. Sube la base a 35 $ tras 5 valoraciones.

## تعليمات للمشتري

```
أرسل لي من فضلك:
1. رابط الموقع (تجريبي أو مباشر).
2. تأكيدًا بأن الموقع ملكك أو أنك مخوّل بطلب فحصه.
3. حسابًا تجريبيًا إن كان في الموقع تسجيل دخول أو دفع وتريد فحصه.
4. أي مشكلات تعرفها مسبقًا حتى لا أكررها في التقرير.
```

## الكلمات المفتاحية

```
اختبار المواقع، فحص موقع، تقرير أخطاء، اختبار البرمجيات، سرعة الموقع
```

## Antes de publicar

- [ ] Perfil completo en Khamsat (foto real, descripción, idiomas).
- [ ] Sube `docs/sample-audit/report.ar.pdf` a la galería (معرض الأعمال) indicando que es un sitio de prácticas público.
- [ ] Regenera el PDF con tu nombre si quieres: `npm run audit -- --from docs/sample-audit --lang ar --pdf --auditor "Tu Nombre"`.
- [ ] Nada de correo, teléfono ni WhatsApp en el texto.
- [ ] Khamsat revisa los servicios antes de publicarlos; puede tardar unos días.
