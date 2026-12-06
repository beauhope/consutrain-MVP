# إتاحة ملفات AFL على GitHub

أظهر GitHub أن المستودع `beauhope/consutrain-MVP` عام. تعتمد `AFL/.gitignore` قائمة سماح للملخصات التالية:

- `.gitignore` و`README.md` و`CHANGELOG.md` و`RELEASE_REGISTER.md` و`ARCHITECTURE.md`.
- `01_Governance/PUBLICATION.md` و`05_Database/README.md` و`07_Quality_Tests/SMOKE_VERIFICATION.md`.
- `08_Deployment/README.md` و`09_Operations/README.md` و`11_Archive/README.md`.

**مقيّد ويحتاج بيئة خاصة أو حماية إضافية.** الحزمة المتكاملة، AFL-REF، مصححات المدرب وملفات التقييم، المحتوى التعليمي الداخلي، أدوات الاختبار وأدلة القبول، حزم التسليم والسجل التفصيلي `FILE_REGISTER.csv`. قد تتضمن هذه الملفات إجابات، إعدادات بيئية، معرفات وبصمات أو قرائن تشغيلية. أي إتاحة انتقائية تحتاج مراجعة الملف والمواد المرتبطة به.

**محلي فقط.** قواعد المستخدمين والجلسات، النسخ الاحتياطية، رموز الدخول، `.env`، إعدادات حساب Cloudflare الفعلية، سجلات التصحيح وملفات المتصفح. احتفظ بها في مساحة وصول مقيّدة خارج أي مسار نشر. ملف `.gitignore` يضبط التتبع في Git، ويحتاج أي مسار نشر مستقل إلى قائمة أصول منفصلة.

في AFL-08A لم يُظهر `git ls-files -- AFL` أي ملف متتبع، ولم يُظهر سجل Git المحلي أي التزام تحت `AFL/`. فحص أسماء الملفات المتتبعة في المستودع بحثًا عن قواعد SQLite وقواعد المستخدمين وملفات env والمفاتيح وWrangler لم يجد تطابقًا بهذه الأنماط. هذا فحص لنطاق AFL وأسماء الملفات، وليس تدقيقًا لمحتوى كامل تاريخ موقع ConsuTrain.

قبل التزام مستقبلي، اعرض قائمة المرشحين من جذر المستودع:

```powershell
git ls-files --cached -- AFL
git ls-files --others --exclude-standard -- AFL
git diff --cached --name-only -- AFL
```
