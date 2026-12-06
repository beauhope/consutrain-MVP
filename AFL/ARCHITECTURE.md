# بنية المختبر

تبدأ المعاينة المحلية من `04_Application/local-preview.mjs`. يهيّئ `local-runtime.mjs` قاعدة SQLite ثم يربط HTTP بالعنوان `127.0.0.1`. يستقبل `worker.mjs` الطلبات، ويتحقق من الجلسة وصلاحية المسار، ثم يستدعي `services.mjs`. تُخدم الواجهة `public/index.html` والشهادات `public/certificates.html` عبر المعالج نفسه. تبقى نسختا `resources/` و`public/resources/` في موضعيهما كما وردتا في الحزمة.

| المكوّن | المرجع البرمجي في `04_Application` | دليل التحقق الموروث |
| --- | --- | --- |
| الحسابات والدفتر والتقارير | `core.mjs` و`account-codes.mjs` و`seed-entries.mjs` | `test_core.mjs` و`oracle-reference.json` |
| التسويات والمالية والإقفال | `finance.mjs` و`closing.mjs` | `test_finance.mjs` و`test_closing.mjs` |
| الدروس والتقييم والمشروع | `education.mjs` و`education-data.mjs` و`public/resources/` | `test_education.mjs` |
| الجلسات والصلاحيات والشهادات | `identity.mjs` و`certificates.mjs` | `test_identity.mjs` و`oracle-qr.json` |
| المساعدات والوثائق والتصدير | `assistants.mjs` و`knowledge*.mjs` و`documentary*.mjs` و`exports.mjs` | `test_assistants.mjs` و`oracle-knowledge.json` |
| الواجهة وHTTP | `public/brand/` و`worker.mjs` و`local-runtime.mjs` | `test_http.mjs` و`test_ui_contract.mjs` و`test_browser.mjs` |
| التهيئة والنسخ والقياس | SQL و`schema-statements.json` وأدوات المشغّل | `test_ops.py` و`test_benchmark.mjs` و`06A_VALIDATION.txt` |

مراجع المتطلبات والتصميم في `02_Requirements` و`03_Design`. محتوى التطبيق التعليمي يُقرأ من حزمة التطبيق. وثائق التدريب الأصلية والمصنفات في `06_Learning_Resources` للتأليف والمراجعة. عند تحديث مادة، حدّث نسخة التشغيل في عمل مستقل واختبر الترابط قبل إصدار الحزمة. تفاصيل البيانات والتشغيل في [فهرس المخططات](05_Database/README.md) و[دليل التشغيل](09_Operations/README.md).
