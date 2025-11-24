/**
 * 🌐 GOOGLE OAUTH STRATEGY
 * =========================
 *
 * المصادقة باستخدام حساب Google
 *
 * 📝 كيف تعمل OAuth 2.0؟
 * ========================
 *
 * 1. المستخدم يضغط "Sign in with Google"
 * 2. يُوجّه لصفحة Google للموافقة
 * 3. Google تطلب الصلاحيات (email, profile)
 * 4. المستخدم يوافق
 * 5. Google تُعيد التوجيه لـ callback URL مع code
 * 6. نستبدل code بـ access token
 * 7. نحصل على معلومات المستخدم
 * 8. نُسجل/نُسجّل دخول المستخدم
 *
 * 🔄 Flow Diagram:
 * ================
 *
 * User                App                Google
 *  │                   │                   │
 *  ├─ Click Login ────▶│                   │
 *  │                   ├─ Redirect ───────▶│
 *  │                   │                   │
 *  │◀─── Login Page ───┤                   │
 *  ├─ Enter Password ─────────────────────▶│
 *  │                   │                   │
 *  │◀─ Redirect (code) ┼───────────────────┤
 *  │                   │                   │
 *  │                   ├─ Exchange code ──▶│
 *  │                   ◀─ Access Token ────┤
 *  │                   │                   │
 *  │                   ├─ Get Profile ────▶│
 *  │                   ◀─ User Data ───────┤
 *  │                   │                   │
 *  │◀─ Logged In ──────┤                   │
 *
 * 💡 متى نستخدمها؟
 * ================
 * ✅ تسهيل عملية التسجيل
 * ✅ تجنب إدارة كلمات المرور
 * ✅ الثقة في Google للأمان
 * ✅ الحصول على بيانات إضافية (بإذن)
 *
 * ⚙️ الإعداد المطلوب:
 * ===================
 * 1. إنشاء مشروع في Google Cloud Console
 * 2. تفعيل Google+ API
 * 3. إنشاء OAuth credentials
 * 4. إضافة Authorized redirect URIs
 * 5. نسخ Client ID و Client Secret
 */

const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/User');

/**
 * تكوين Google Strategy
 *
 * @param {Object} passport - كائن Passport
 */
module.exports = function (passport) {
  passport.use(
    'google', // اسم الاستراتيجية
    new GoogleStrategy(
      {
        /**
         * 🔑 Client ID
         * ===========
         * معرّف تطبيقك عند Google
         *
         * 📝 الحصول عليه:
         * 1. Google Cloud Console
         * 2. APIs & Services
         * 3. Credentials
         * 4. Create Credentials → OAuth client ID
         */
        clientID: process.env.GOOGLE_CLIENT_ID,

        /**
         * 🔐 Client Secret
         * ================
         * المفتاح السري لتطبيقك
         *
         * ⚠️ لا تشاركه أبداً!
         * - استخدم .env
         * - لا تضعه في Git
         * - غيّره إذا تسرّب
         */
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,

        /**
         * 🔄 Callback URL
         * ===============
         * المسار الذي يُعيد Google التوجيه إليه
         *
         * ⚠️ يجب أن يطابق المُسجل في Google Console
         *
         * أمثلة:
         * - Development: http://localhost:3000/auth/google/callback
         * - Production: https://yourapp.com/auth/google/callback
         */
        callbackURL: process.env.GOOGLE_CALLBACK_URL || '/auth/google/callback',

        /**
         * 📋 Scope
         * ========
         * الصلاحيات المطلوبة من المستخدم
         *
         * الافتراضية:
         * - profile: الاسم، الصورة، الـ ID
         * - email: البريد الإلكتروني
         *
         * صلاحيات إضافية:
         * - https://www.googleapis.com/auth/calendar.readonly
         * - https://www.googleapis.com/auth/drive.readonly
         *
         * ⚠️ لا تطلب صلاحيات لا تحتاجها!
         */
        // scope: ['profile', 'email'],  // الافتراضية

        /**
         * 🔄 passReqToCallback
         * ====================
         * هل نريد req في الـ callback؟
         */
        passReqToCallback: false,
      },

      /**
       * 🔍 Verify Callback
       * ==================
       *
       * يُستدعى بعد نجاح المصادقة من Google
       *
       * @param {String} accessToken - للوصول لـ Google APIs
       * @param {String} refreshToken - لتجديد الـ access token
       * @param {Object} profile - معلومات المستخدم من Google
       * @param {Function} done - Callback للإرجاع
       *
       * 📦 Profile Structure:
       * ====================
       * {
       *   id: '1234567890',
       *   displayName: 'John Doe',
       *   name: {
       *     familyName: 'Doe',
       *     givenName: 'John'
       *   },
       *   emails: [
       *     { value: 'john@gmail.com', verified: true }
       *   ],
       *   photos: [
       *     { value: 'https://lh3.googleusercontent.com/...' }
       *   ],
       *   provider: 'google',
       *   _json: { ... }  // البيانات الكاملة
       * }
       */
      async (accessToken, refreshToken, profile, done) => {
        try {
          console.log('🔍 Google Profile:', {
            id: profile.id,
            email: profile.emails[0]?.value,
            name: profile.displayName,
          });

          // 1️⃣ استخراج البيانات من الـ profile
          const email = profile.emails[0]?.value;
          const googleId = profile.id;
          const name = profile.displayName;
          const avatar = profile.photos[0]?.value;

          // 2️⃣ التحقق: هل لدينا email؟
          if (!email) {
            return done(null, false, {
              message: 'لم نتمكن من الحصول على البريد الإلكتروني من Google',
            });
          }

          // 3️⃣ البحث عن مستخدم موجود
          let user = await User.findOne({
            $or: [
              { googleId: googleId }, // نفس Google ID
              { email: email }, // أو نفس البريد
            ],
          });

          // 4️⃣ السيناريوهات المختلفة
          if (user) {
            // ✅ المستخدم موجود

            // التحقق: هل سجّل بطريقة أخرى؟
            if (user.provider !== 'google' && !user.googleId) {
              // مثال: سجّل بـ email/password أولاً، الآن يستخدم Google

              // نربط الحسابين
              user.googleId = googleId;
              user.avatar = avatar || user.avatar;

              console.log('🔗 ربط حساب Google بحساب موجود:', email);
            }

            // تحديث آخر تسجيل دخول والصورة
            user.lastLogin = Date.now();
            user.avatar = avatar || user.avatar;

            await user.save();

            return done(null, user);
          }

          // 5️⃣ إنشاء مستخدم جديد
          user = await User.create({
            email: email,
            name: name,
            avatar: avatar,
            provider: 'google',
            googleId: googleId,
            isVerified: true, // Google accounts مُفعّلة تلقائياً
          });

          console.log('✅ مستخدم جديد من Google:', email);

          // 6️⃣ (اختياري) حفظ الـ tokens
          // يمكن استخدامها لاحقاً للوصول لـ Google APIs
          // user.googleAccessToken = accessToken;
          // user.googleRefreshToken = refreshToken;
          // await user.save();

          return done(null, user);
        } catch (error) {
          // ❌ خطأ في السيرفر
          console.error('❌ Google Strategy Error:', error);
          return done(error, false);
        }
      }
    )
  );
};

/**
 * 📚 ملاحظات مهمة:
 * ================
 *
 * 1️⃣ Access Token vs Refresh Token:
 * ----------------------------------
 *
 * Access Token:
 * - قصير المدى (1 ساعة عادة)
 * - للوصول لـ Google APIs
 * - مثال: قراءة Gmail، Drive، Calendar
 *
 * Refresh Token:
 * - طويل المدى (لا ينتهي عادة)
 * - لتجديد الـ Access Token
 * - لا يُعطى دائماً (يعتمد على الصلاحيات)
 *
 * 💡 متى نحفظهم؟
 * - إذا أردنا الوصول لـ Google APIs لاحقاً
 * - مثال: تطبيق يقرأ رسائل Gmail
 *
 * 2️⃣ Privacy & Security:
 * ----------------------
 *
 * ⚠️ البيانات التي نحصل عليها:
 * ✅ نحفظها في قاعدة بياناتنا
 * ✅ مسؤولين عن حمايتها (GDPR, etc.)
 *
 * 💡 Best Practices:
 * - اطلب فقط ما تحتاجه
 * - وضّح للمستخدم لماذا
 * - اسمح بالحذف
 * - شفّر البيانات الحساسة
 *
 * 3️⃣ Account Linking:
 * -------------------
 *
 * ماذا لو المستخدم:
 * - سجّل بـ email/password
 * - ثم حاول تسجيل الدخول بـ Google
 *
 * الحل في الكود أعلاه:
 * ✅ نربط الحسابين
 * ✅ نحدّث googleId
 * ✅ المستخدم يمكنه استخدام الطريقتين
 *
 * بديل آخر:
 * ❌ رفض ربط الحسابات
 * ❌ إجبار المستخدم على طريقة واحدة
 * (أقل مرونة، لكن أبسط)
 *
 * 4️⃣ Error Handling:
 * ------------------
 *
 * الأخطاء المحتملة:
 * - المستخدم رفض الصلاحيات
 * - Google API معطلة
 * - لا يوجد email في الـ profile
 * - خطأ في قاعدة البيانات
 *
 * 💡 التعامل معها:
 * - رسائل واضحة للمستخدم
 * - Logging للأخطاء
 * - Fallback mechanisms
 *
 * 5️⃣ Testing:
 * -----------
 *
 * ⚠️ صعوبات في الاختبار:
 * - يحتاج redirect خارجي
 * - يحتاج حساب Google حقيقي
 * - صعب mock OAuth flow
 *
 * 💡 الحلول:
 * - استخدم Google test accounts
 * - Mock الـ Strategy في الاختبارات
 * - استخدم Passport-stub للـ testing
 *
 * 6️⃣ Multiple OAuth Providers:
 * ----------------------------
 *
 * إذا استخدمنا Google + Facebook + GitHub:
 *
 * User Schema:
 * {
 *   email: 'user@example.com',
 *   provider: 'google',        // آخر provider مستخدم
 *   googleId: '123',
 *   facebookId: null,
 *   githubId: null,
 *   // أو
 *   providers: [
 *     { name: 'google', id: '123' },
 *     { name: 'facebook', id: '456' }
 *   ]
 * }
 *
 * 💡 يسمح بـ:
 * - تسجيل الدخول بأي طريقة
 * - ربط عدة حسابات
 * - مرونة أكبر للمستخدم
 */

/**
 * 🔧 إعداد Google Cloud Console:
 * ==============================
 *
 * 1. اذهب إلى: https://console.cloud.google.com/
 *
 * 2. إنشاء مشروع جديد:
 *    - اضغط "New Project"
 *    - أدخل اسم المشروع
 *    - اضغط "Create"
 *
 * 3. تفعيل Google+ API:
 *    - اذهب لـ "APIs & Services" → "Library"
 *    - ابحث عن "Google+ API"
 *    - اضغط "Enable"
 *
 * 4. إنشاء OAuth credentials:
 *    - "APIs & Services" → "Credentials"
 *    - "Create Credentials" → "OAuth client ID"
 *    - اختر "Web application"
 *    - أدخل الاسم
 *
 * 5. Authorized redirect URIs:
 *    أضف:
 *    - http://localhost:3000/auth/google/callback
 *    - https://yourapp.com/auth/google/callback
 *
 * 6. انسخ:
 *    - Client ID
 *    - Client Secret
 *
 * 7. ضعهم في .env:
 *    GOOGLE_CLIENT_ID=your-client-id
 *    GOOGLE_CLIENT_SECRET=your-client-secret
 *
 * 8. اضغط "Create"
 *
 * ✅ جاهز للاستخدام!
 */
