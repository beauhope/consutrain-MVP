# ConsuTrain Accounting & Finance Lab

`AFL` هو المرجع المحلي لتطوير المختبر المحاسبي والمالي بالعربية والفرنسية. النسخة المرجعية للتشغيل `AFL-CLOUD-06A Closed Candidate V1`. تعرض صفحتا `/accounting/` و`/fr/accounting/` تعريف AFL V1.0 وحالة الإتاحة. يبقى التطبيق مغلقًا للعموم.

| المجلد | المرجع |
| --- | --- |
| `01_Governance` | وثائق التأطير وAFL-REF V3.3 وسياسة الإتاحة |
| `02_Requirements` | دفاتر التحملات والمرجع البيداغوجي بالعربية والفرنسية |
| `03_Design` | التصميم الوظيفي ونظام التصميم |
| `04_Application` | حزمة 06A الكاملة ببنيتها الأصلية |
| `05_Database` | فهرس مخططات التهيئة ومواضعها في الحزمة |
| `06_Learning_Resources` | ملفات التدريب والمصنفات والتقييمات |
| `07_Quality_Tests` | أدلة تحقق منقولة ونتيجة تحقق التنظيم |
| `08_Deployment` | مراجع التجهيز المغلق وقيود النشر |
| `09_Operations` | بدء التشغيل والصيانة والاسترجاع |
| `10_Releases` | حزم تسليم التدريب الأصلية |
| `11_Archive` | إصدارات AFL-REF السابقة ونسخة Python المؤرشفة |

من جذر المستودع في PowerShell، استخدم Node.js 24 أو أحدث:

```powershell
node .\AFL\04_Application\local-preview.mjs --new "$env:LOCALAPPDATA\ConsuTrain-AFL-06A" --username afladmin --port 8766
```

افتح `http://127.0.0.1:8766`. احفظ مفتاح الإدارة الذي يظهر مرة واحدة في مكان آمن. لإعادة التشغيل استخدم `--resume` مع المسار نفسه. التفاصيل في [دليل التشغيل](09_Operations/README.md).

راجع [البنية](ARCHITECTURE.md)، [سجل الإصدارات](RELEASE_REGISTER.md) و[سياسة الإتاحة](01_Governance/PUBLICATION.md). يتوفر فهرس الملفات `FILE_REGISTER.csv` وتقرير التوحيد `01_Governance/CONSOLIDATION_REPORT.md` في النسخة المحلية.
