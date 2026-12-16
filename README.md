# Layli & Crino — iOS build (unsigned IPA)

هذا المستودع يبني ملفات **IPA غير موقعة** لتطبيقي Layli و Crino على خادم macOS تابع لـGitHub Actions (مجاني).

## لماذا غير موقعة؟

Apple تمنع تثبيت أي تطبيق على iPhone/iPad إلا بتوقيع من حساب Apple Developer. البناء على Windows مستحيل تقنياً (يحتاج Xcode).
هذا المستودع يقوم بالجزء الممكن: إنتاج `.ipa` جاهز. التثبيت يحتاج أحد الطرق التالية:

| الطريقة | التكلفة | المدة | ملاحظات |
| --- | --- | --- | --- |
| **PWA** (مشاركة ← إضافة إلى الشاشة الرئيسية) | 0 | فوري | الطريقة الوحيدة المجانية والمناسبة لإرسالها للناس |
| Sideloadly / AltStore (حساب Apple مجاني) | 0 | 7 أيام ثم إعادة توقيع | يحتاج كمبيوتر + iTunes/iCloud، جهاز واحد |
| TestFlight | 99$/سنة | 90 يوم لكل بناء | الأسهل للتوزيع الحقيقي |
| App Store | 99$/سنة | دائم | مراجعة Apple |

## كيف تُنتج الـIPA

1. اذهب إلى تبويب **Actions** في هذا المستودع.
2. اختر **Build iOS (unsigned IPA)** ← **Run workflow**.
3. بعد ~10 دقائق نزّل الـArtifacts: `layli-ipa` و `crino-ipa`.
4. فك الضغط → تحصل على `Layli-unsigned.ipa` / `Crino-unsigned.ipa`.

## التثبيت على الجهاز (Sideloadly)

1. نزّل [Sideloadly](https://sideloadly.io/) على Windows.
2. وصّل الآيفون بالكابل.
3. اسحب ملف `.ipa` إلى Sideloadly، أدخل Apple ID (حساب مجاني يكفي).
4. Sideloadly يوقّع ويثبّت. بعد 7 أيام أعد العملية.

## ملاحظات تقنية

- Bundle IDs: `app.layli.babysleep` و `app.crino.match`.
- Layli يتصل بـ`https://layli-baby-sleep-35sr8d-preview.freebuff.site`، Crino بـ`https://crino.dpdns.org`.
- iOS Deployment Target: 16.0.
- لتوقيع حقيقي (TestFlight/App Store) أضف Secrets: شهادة التوزيع + Provisioning Profile، ثم استبدل خطوة `Archive (unsigned)` بـ`-exportArchive` مع `ExportOptions.plist`.

## البناء المحلي

```bash
cd layli   # أو crino
npm install
npm run build
npx cap sync ios
npx cap open ios   # على macOS فقط
```
