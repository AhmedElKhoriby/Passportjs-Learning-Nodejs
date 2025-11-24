/**
 * 📘 FACEBOOK OAUTH STRATEGY
 * ===========================
 *
 * المصادقة باستخدام حساب Facebook
 *
 * 🔄 OAuth Flow (نفس المبدأ لكل OAuth):
 * =====================================
 * 1. User → App: "Login with Facebook"
 * 2. App → Facebook: "طلب مصادقة"
 * 3. Facebook → User: "السماح بالوصول؟"
 * 4. User → Facebook: "موافق"
 * 5. Facebook → App: "Code"
 * 6. App → Facebook: "Code مقابل Token"
 * 7. Facebook → App: "Access Token"
 * 8. App → Facebook: "معلومات المستخدم؟"
 * 9. Facebook → App: "البيانات"
 * 10. App: تسجيل/دخول المستخدم
 *
 * ⚙️ الإعداد المطلوب:
 * ===================
 * 1. إنشاء تطبيق في Facebook Developers
 * 2. إضافة Facebook Login product
 * 3. تكوين OAuth Redirect URIs
 * 4. الحصول على App ID و App Secret
 */

const FacebookStrategy = require('passport-facebook').Strategy;
const User = require('../models/User');

/**
 * تكوين Facebook Strategy
 *
 * @param {Object} passport - كائن Passport
 */
module.exports = function (passport) {
  passport.use(
    'facebook',
    new FacebookStrategy(
      {
        /**
         * 🔑 App ID
         * =========
         * معرّف تطبيقك عند Facebook
         */
        clientID: process.env.FACEBOOK_APP_ID,

        /**
         * 🔐 App Secret
         * =============
         * المفتاح السري
         *
         * ⚠️ أبداً لا تشاركه!
         */
        clientSecret: process.env.FACEBOOK_APP_SECRET,

        /**
         * 🔄 Callback URL
         * ===============
         */
        callbackURL:
          process.env.FACEBOOK_CALLBACK_URL || '/auth/facebook/callback',

        /**
         * 📋 Profile Fields
         * =================
         * الحقول المطلوبة من الـ profile
         *
         * الافتراضية: id, displayName
         *
         * حقول إضافية:
         * - email
         * - name (first_name, last_name, middle_name)
         * - picture
         * - age_range
         * - birthday
         * - gender
         * - location
         *
         * 💡 كلما طلبت أقل، كان أفضل للخصوصية
         */
        profileFields: [
          'id',
          'displayName',
          'email',
          'picture.type(large)',
          'name',
        ],

        /**
         * 🔒 Enable Proof
         * ===============
         * أمان إضافي - يُفضل تفعيله
         *
         * يُرسل App Secret في الـ requests للتحقق
         */
        enableProof: true,

        passReqToCallback: false,
      },

      /**
       * 🔍 Verify Callback
       * ==================
       *
       * @param {String} accessToken - للوصول لـ Facebook Graph API
       * @param {String} refreshToken - لتجديد الـ token (نادراً في Facebook)
       * @param {Object} profile - معلومات المستخدم
       * @param {Function} done - Callback
       *
       * 📦 Profile Structure:
       * ====================
       * {
       *   id: '1234567890',
       *   displayName: 'John Doe',
       *   name: {
       *     familyName: 'Doe',
       *     givenName: 'John',
       *     middleName: 'M'
       *   },
       *   emails: [
       *     { value: 'john@facebook.com' }
       *   ],
       *   photos: [
       *     { value: 'https://platform-lookaside.fbsbx.com/...' }
       *   ],
       *   provider: 'facebook',
       *   _json: { ... }
       * }
       */
      async (accessToken, refreshToken, profile, done) => {
        try {
          console.log('🔍 Facebook Profile:', {
            id: profile.id,
            email: profile.emails?.[0]?.value,
            name: profile.displayName,
          });

          // 1️⃣ استخراج البيانات
          const email = profile.emails?.[0]?.value;
          const facebookId = profile.id;
          const name = profile.displayName;
          const avatar = profile.photos?.[0]?.value;

          // 2️⃣ التحقق: هل لدينا email؟
          // ⚠️ Facebook قد لا يُعطي email إذا:
          // - المستخدم لم يُفعّل بريده
          // - رفض مشاركة البريد
          if (!email) {
            return done(null, false, {
              message:
                'لم نتمكن من الحصول على البريد الإلكتروني. يرجى استخدام طريقة تسجيل أخرى.',
            });
          }

          // 3️⃣ البحث عن المستخدم
          let user = await User.findOne({
            $or: [{ facebookId: facebookId }, { email: email }],
          });

          // 4️⃣ المستخدم موجود
          if (user) {
            // ربط حساب Facebook إذا لم يكن مربوط
            if (!user.facebookId) {
              user.facebookId = facebookId;
              console.log('🔗 ربط حساب Facebook بحساب موجود:', email);
            }

            // تحديث البيانات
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
            provider: 'facebook',
            facebookId: facebookId,
            isVerified: true,
          });

          console.log('✅ مستخدم جديد من Facebook:', email);

          return done(null, user);
        } catch (error) {
          console.error('❌ Facebook Strategy Error:', error);
          return done(error, false);
        }
      }
    )
  );
};

/**
 * 📚 الفروقات بين Facebook و Google OAuth:
 * =========================================
 *
 * | الميزة              | Facebook        | Google           |
 * |---------------------|-----------------|------------------|
 * | Email Always        | ❌ قد لا يُعطى | ✅ دائماً        |
 * | Refresh Token       | ❌ نادراً      | ✅ عادة          |
 * | Token Expiration    | 60 days         | 1 hour           |
 * | Profile Data        | محدود           | غني              |
 * | API Quality         | متوسط           | ممتاز            |
 * | Privacy Concerns    | 🔴 عالية       | 🟡 متوسطة       |
 *
 * 💡 ملاحظات:
 * -----------
 *
 * 1️⃣ Facebook و Email:
 * -------------------
 * Facebook قد لا يُعطي email إذا:
 * - المستخدم لم يُضف email لحسابه
 * - المستخدم رفض الإذن
 * - حساب Facebook مُنشأ بـ phone number
 *
 * الحل:
 * أ. اطلب email يدوياً بعد التسجيل
 * ب. اسمح بالتسجيل بدون email (استخدم facebookId فقط)
 * ج. ارفض التسجيل واطلب Google أو Local
 *
 * 2️⃣ Facebook Token Expiration:
 * -----------------------------
 * - Short-lived token: ساعات قليلة
 * - Long-lived token: 60 يوم
 * - لا يُجدد تلقائياً (عادة)
 *
 * إذا أردت استخدام Facebook API:
 * - احفظ الـ token
 * - تحقق من expiration
 * - اطلب تسجيل دخول جديد عند الحاجة
 *
 * 3️⃣ Privacy & Trust:
 * -------------------
 * بعد فضائح Cambridge Analytica:
 * - المستخدمون أقل ثقة في Facebook
 * - يُفضلون Google أو Apple
 * - قد يرفضون مشاركة البيانات
 *
 * 💡 نصيحة:
 * - وفر عدة خيارات (Google, Facebook, Local)
 * - لا تعتمد فقط على Facebook
 *
 * 4️⃣ Facebook Graph API:
 * ----------------------
 * يمكن استخدام accessToken للحصول على:
 * - Posts
 * - Friends (محدود الآن)
 * - Likes
 * - Photos
 *
 * مثال:
 * ```javascript
 * const response = await fetch(
 *   `https://graph.facebook.com/me?access_token=${accessToken}`
 * );
 * const data = await response.json();
 * ```
 *
 * ⚠️ الصلاحيات محدودة الآن بعد التحديثات
 */

/**
 * 🔧 إعداد Facebook Developers:
 * =============================
 *
 * 1. اذهب إلى: https://developers.facebook.com/
 *
 * 2. إنشاء تطبيق:
 *    - اضغط "My Apps" → "Create App"
 *    - اختر "Consumer" أو "None"
 *    - أدخل App Name
 *    - أدخل App Contact Email
 *    - اضغط "Create App"
 *
 * 3. إضافة Facebook Login:
 *    - من Dashboard، ابحث عن "Facebook Login"
 *    - اضغط "Set Up"
 *    - اختر "Web"
 *    - أدخل Site URL: http://localhost:3000
 *
 * 4. إعدادات OAuth:
 *    - Settings → Basic
 *    - انسخ App ID و App Secret
 *
 *    - Facebook Login → Settings
 *    - Valid OAuth Redirect URIs:
 *      • http://localhost:3000/auth/facebook/callback
 *      • https://yourapp.com/auth/facebook/callback
 *
 * 5. في .env:
 *    FACEBOOK_APP_ID=your-app-id
 *    FACEBOOK_APP_SECRET=your-app-secret
 *
 * 6. App Review (للإنتاج):
 *    - في البداية، التطبيق في "Development Mode"
 *    - يعمل فقط مع admins/developers/testers
 *    - للنشر العام، تحتاج "App Review"
 *
 *    - اذهب لـ "App Review"
 *    - اطلب الصلاحيات: email, public_profile
 *    - قد يستغرق أيام للموافقة
 *
 * 7. تبديل إلى Live Mode:
 *    - Settings → Basic
 *    - في الأعلى، حوّل من Development إلى Live
 *
 * ✅ جاهز!
 *
 * ⚠️ ملاحظة:
 * في Development Mode:
 * - فقط الحسابات المُضافة في "Roles" يمكنها التسجيل
 * - أضف test users من: Roles → Test Users
 */
