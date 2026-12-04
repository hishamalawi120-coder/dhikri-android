# ذِكري – Dhikri (نسخة Android الأصلية بلغة Flutter & Dart)

هذا المجلد يحتوي على المشروع الكامل لتطبيق Android الأصلي ويعمل دون إنترنت.

## المميزات التقنية المدمجة
- **قاعدة بيانات محلية (SQLite عبر `sqflite`)**: لحفظ المفضلة، الإحصائيات اليومية، سجل الإشعارات، وجدول المواعيد.
- **إشعارات خلفية تعمل عند إغلاق التطبيق**: عبر `workmanager` و `flutter_local_notifications` مع احترام أوقات النوم والهدوء ومنع تكرار الذكر نفسه، وفتح الذكر مباشرة عند النقر على الإشعار حتى من حالة الإغلاق التام.
- **منبهات يومية دقيقة**: عبر `timezone` و `SCHEDULE_EXACT_ALARM` وإعادة الجدولة بعد إعادة تشغيل الهاتف (`RECEIVE_BOOT_COMPLETED`).

## خطوات التجهيز والتوقيع وبناء ملف Android APK
1. تأكد من تثبيت **Flutter SDK** و **Android SDK** و **Java 17** على جهازك.
2. إذا لم يكن ملف `android/gradle/wrapper/gradle-wrapper.jar` موجوداً بعد، شغّل داخل هذا المجلد:
   ```bash
   flutter create . --platforms=android
   ```
   *(ملاحظة: لا يكتب الأمر فوق `lib/` أو `AndroidManifest.xml` المخصص، أو يمكنك توليد الـ wrapper بـ `gradle wrapper --gradle-version 8.5` داخل مجلد `android/`).*
3. لإصدار نسخة نشر نهائية موقعة (`Release`):
   - أنشئ مفتاح توقيع (`keystore`) باستخدام `keytool`:
     ```bash
     mkdir -p android/keystore
     keytool -genkey -v -keystore android/keystore/dhikri-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias dhikri_release_key
     ```
   - انسخ `android/key.properties.example` إلى `android/key.properties` وضع بيانات المفتاح الحقيقية.
4. لبناء ملف الـ APK:
   ```bash
   flutter pub get
   flutter build apk --release
   ```
   سيُحفظ الملف في: `build/app/outputs/flutter-apk/app-release.apk`
