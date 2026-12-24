# بناء نسخ المتاجر — سفرة

appId المقترح: `com.islamturky.Sfraa` (لازم يطابق المسجل في App Store Connect وPlay Console؛ غيّره في capacitor.config.ts ومشاريع android/ios قبل أول رفع لو عايز غيره).

## Android (AAB)
المتطلبات: JDK 21 + Android SDK (compile/target API 37 — فوق حد Google ‏API 36).
```sh
npm install && npx cap sync android
cd android && ./gradlew bundleRelease
```
التوقيع: أنشئ upload keystore مرة واحدة واحتفظ بيه وبكلمات مروره في مكان آمن. ضيف إعدادات signing في android/app/build.gradle من ملف keystore.properties غير مرفوع على Git.
البيئة الحالية (VM) مفيهاش Java/Android SDK، فالبناء الفعلي محتاج تثبيتهم أو CI (Codemagic/GitHub Actions).

## iOS
المتطلبات: Mac + Xcode + حساب Apple Developer ‏(99$/سنة)، أو بناء سحابي (Codemagic / Ionic Appflow).
```sh
npm install && npx cap sync ios && npx cap open ios
```
في Xcode: اختر Team، Archive ثم Distribute إلى App Store Connect. أوصاف أذونات الكاميرا والصور في Info.plist بالعربي.

## ملحوظة معمارية
التطبيق Next.js على Vercel، والقشرة الأصلية بتحمّله من sfraa-full-islamturky.vercel.app مع plugins أصلية (مشاركة/كاميرا/إشعارات محلية/حفظ أوفلاين/splash). قبل الإرسال تأكد إن نسخة الإنتاج على Vercel هي نسخة فرع store-readiness بعد دمجه وموافقة إسلام.
