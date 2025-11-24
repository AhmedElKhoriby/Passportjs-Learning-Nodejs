/**
 * 🐙 GITHUB OAUTH STRATEGY
 * =========================
 *
 * المصادقة باستخدام حساب GitHub
 *
 * 💡 لماذا GitHub OAuth؟
 * =======================
 * ✅ شائع في تطبيقات المطورين
 * ✅ موثوق وسريع
 * ✅ يُعطي معلومات إضافية (repos, gists, etc.)
 * ✅ لا مشاكل خصوصية كبيرة
 *
 * 🎯 Use Cases:
 * =============
 * - منصات تعلم البرمجة
 * - Code collaboration tools
 * - Developer portfolios
 * - CI/CD platforms
 * - Code review tools
 *
 * ⚙️ الإعداد المطلوب:
 * ===================
 * 1. إنشاء OAuth App في GitHub Settings
 * 2. الحصول على Client ID و Client Secret
 * 3. تحديد Authorization callback URL
 */

const GitHubStrategy = require('passport-github2').Strategy;
const User = require('../models/User');

/**
 * تكوين GitHub Strategy
 *
 * @param {Object} passport - كائن Passport
 */
module.exports = function (passport) {
  passport.use(
    'github',
    new GitHubStrategy(
      {
        /**
         * 🔑 Client ID
         * ===========
         */
        clientID: process.env.GITHUB_CLIENT_ID,

        /**
         * 🔐 Client Secret
         * ================
         */
        clientSecret: process.env.GITHUB_CLIENT_SECRET,

        /**
         * 🔄 Callback URL
         * ===============
         */
        callbackURL: process.env.GITHUB_CALLBACK_URL || '/auth/github/callback',

        /**
         * 📋 Scope
         * ========
         * الصلاحيات المطلوبة
         *
         * الأساسية:
         * - user:email (قراءة البريد الإلكتروني)
         *
         * إضافية:
         * - read:user (معلومات الملف الشخصي)
         * - repo (الوصول للـ repositories)
         * - gist (الوصول للـ gists)
         * - notifications (الإشعارات)
         *
         * 💡 كلما أقل، كان أفضل
         */
        scope: ['user:email', 'read:user'],

        passReqToCallback: false,
      },

      /**
       * 🔍 Verify Callback
       * ==================
       *
       * @param {String} accessToken - للوصول لـ GitHub API
       * @param {String} refreshToken - null عادة في GitHub
       * @param {Object} profile - معلومات المستخدم
       * @param {Function} done - Callback
       *
       * 📦 Profile Structure:
       * ====================
       * {
       *   id: '12345',
       *   displayName: 'John Doe',
       *   username: 'johndoe',
       *   profileUrl: 'https://github.com/johndoe',
       *   emails: [
       *     { value: 'john@example.com', primary: true, verified: true }
       *   ],
       *   photos: [
       *     { value: 'https://avatars.githubusercontent.com/u/12345' }
       *   ],
       *   provider: 'github',
       *   _json: {
       *     login: 'johndoe',
       *     name: 'John Doe',
       *     company: '@acme',
       *     blog: 'https://johndoe.com',
       *     location: 'San Francisco',
       *     bio: 'Full Stack Developer',
       *     public_repos: 50,
       *     public_gists: 10,
       *     followers: 100,
       *     following: 50,
       *     created_at: '2015-01-01T00:00:00Z',
       *     updated_at: '2023-12-01T00:00:00Z'
       *   }
       * }
       */
      async (accessToken, refreshToken, profile, done) => {
        try {
          console.log('🔍 GitHub Profile:', {
            id: profile.id,
            username: profile.username,
            email: profile.emails?.[0]?.value,
          });

          // 1️⃣ استخراج البيانات
          // GitHub قد يُعطي عدة emails
          // نأخذ الـ primary أو الأول
          const emails = profile.emails || [];
          const primaryEmail =
            emails.find((e) => e.primary)?.value || emails[0]?.value;

          const githubId = profile.id;
          const username = profile.username;
          const name = profile.displayName || username;
          const avatar = profile.photos?.[0]?.value;

          // 2️⃣ التحقق: هل لدينا email؟
          // ⚠️ GitHub قد لا يُعطي email إذا:
          // - جميع emails خاصة (private)
          // - المستخدم رفض الإذن
          if (!primaryEmail) {
            return done(null, false, {
              message:
                'لم نتمكن من الحصول على البريد الإلكتروني. يرجى جعل بريدك الإلكتروني عام في GitHub.',
            });
          }

          // 3️⃣ البحث عن المستخدم
          let user = await User.findOne({
            $or: [{ githubId: githubId }, { email: primaryEmail }],
          });

          // 4️⃣ المستخدم موجود
          if (user) {
            // ربط حساب GitHub إذا لم يكن مربوط
            if (!user.githubId) {
              user.githubId = githubId;
              console.log('🔗 ربط حساب GitHub بحساب موجود:', primaryEmail);
            }

            // تحديث البيانات
            user.lastLogin = Date.now();
            user.avatar = avatar || user.avatar;

            // (اختياري) حفظ معلومات إضافية من GitHub
            if (profile._json) {
              user.githubUsername = username;
              // user.githubBio = profile._json.bio;
              // user.githubLocation = profile._json.location;
            }

            await user.save();

            return done(null, user);
          }

          // 5️⃣ إنشاء مستخدم جديد
          user = await User.create({
            email: primaryEmail,
            name: name,
            avatar: avatar,
            provider: 'github',
            githubId: githubId,
            githubUsername: username,
            isVerified: true, // GitHub emails مُفعّلة
          });

          console.log('✅ مستخدم جديد من GitHub:', primaryEmail);

          // 6️⃣ (اختياري) حفظ Access Token
          // للوصول لـ GitHub API لاحقاً
          // user.githubAccessToken = accessToken;
          // await user.save();

          return done(null, user);
        } catch (error) {
          console.error('❌ GitHub Strategy Error:', error);
          return done(error, false);
        }
      }
    )
  );
};

/**
 * 📚 معلومات إضافية عن GitHub OAuth:
 * ===================================
 *
 * 1️⃣ GitHub Email Privacy:
 * ------------------------
 * GitHub يسمح للمستخدمين بإخفاء email
 *
 * في Settings → Emails:
 * - ✅ Keep my email addresses private
 *
 * في هذه الحالة:
 * - profile.emails = []
 * - يمكن استخدام: {id}+{username}@users.noreply.github.com
 *
 * مثال:
 * ```javascript
 * if (!primaryEmail) {
 *   // استخدام GitHub noreply email
 *   const noreplyEmail = `${profile.id}+${profile.username}@users.noreply.github.com`;
 *   // ...
 * }
 * ```
 *
 * ⚠️ لكن:
 * - هذا Email غير حقيقي
 * - لا يمكن إرسال رسائل إليه
 * - مناسب فقط للتعريف
 *
 * 2️⃣ Accessing GitHub API:
 * ------------------------
 * إذا حفظت accessToken، يمكنك:
 *
 * ```javascript
 * // جلب repos المستخدم
 * const repos = await fetch('https://api.github.com/user/repos', {
 *   headers: {
 *     'Authorization': `token ${accessToken}`,
 *     'Accept': 'application/vnd.github.v3+json'
 *   }
 * });
 *
 * // جلب gists
 * const gists = await fetch('https://api.github.com/gists', {
 *   headers: {
 *     'Authorization': `token ${accessToken}`,
 *     'Accept': 'application/vnd.github.v3+json'
 *   }
 * });
 * ```
 *
 * 💡 Use Cases:
 * - عرض repos في الملف الشخصي
 * - Import code من GitHub
 * - Auto-deploy من GitHub
 * - Sync gists
 *
 * 3️⃣ Token Scopes:
 * ----------------
 *
 * | Scope          | الوصول                                      |
 * |----------------|---------------------------------------------|
 * | (no scope)     | public data فقط                            |
 * | user           | read/write access to profile               |
 * | user:email     | read access to email                       |
 * | read:user      | read access to profile (read-only)         |
 * | repo           | full access to repositories                |
 * | public_repo    | access to public repositories              |
 * | gist           | write access to gists                      |
 * | admin:org      | full access to organizations               |
 *
 * 💡 Best Practice:
 * اطلب أقل الصلاحيات الممكنة
 *
 * 4️⃣ Rate Limiting:
 * -----------------
 * GitHub API له حدود:
 *
 * بدون Authentication:
 * - 60 requests/hour
 *
 * مع Authentication (OAuth token):
 * - 5000 requests/hour
 *
 * للتحقق من الحد:
 * ```javascript
 * const response = await fetch('https://api.github.com/rate_limit', {
 *   headers: { 'Authorization': `token ${accessToken}` }
 * });
 * ```
 *
 * 5️⃣ Two-Factor Authentication (2FA):
 * -----------------------------------
 * GitHub يدعم 2FA
 *
 * ✅ OAuth يعمل حتى مع 2FA
 * - المستخدم يُدخل 2FA code في GitHub
 * - ثم يُوافق على الصلاحيات
 * - OAuth flow عادي بعدها
 *
 * ⚠️ لكن:
 * - Personal Access Tokens تحتاج إعداد خاص مع 2FA
 *
 * 6️⃣ GitHub Apps vs OAuth Apps:
 * -----------------------------
 *
 * OAuth Apps (ما نستخدمه):
 * - للمصادقة والتعريف
 * - User-centric
 * - تعمل نيابة عن المستخدم
 *
 * GitHub Apps:
 * - للتكامل العميق
 * - Repository-centric
 * - صلاحيات دقيقة جداً
 * - مثل: CI/CD bots
 *
 * 💡 لتطبيقنا، OAuth Apps كافية
 */

/**
 * 🔧 إعداد GitHub OAuth App:
 * ==========================
 *
 * 1. اذهب إلى: https://github.com/settings/developers
 *
 * 2. OAuth Apps:
 *    - اضغط "New OAuth App"
 *
 * 3. معلومات التطبيق:
 *    Application name: "My App"
 *    Homepage URL: http://localhost:3000
 *    Application description: "OAuth tutorial"
 *
 *    Authorization callback URL:
 *    - http://localhost:3000/auth/github/callback
 *
 *    ⚠️ يجب أن يكون URL دقيق!
 *
 * 4. اضغط "Register application"
 *
 * 5. ستحصل على:
 *    - Client ID (عام، يمكن مشاركته)
 *    - Client Secret (سري!)
 *
 * 6. Generate Client Secret:
 *    - اضغط "Generate a new client secret"
 *    - انسخه فوراً (يظهر مرة واحدة فقط!)
 *
 * 7. في .env:
 *    GITHUB_CLIENT_ID=your-client-id
 *    GITHUB_CLIENT_SECRET=your-client-secret
 *
 * 8. للإنتاج:
 *    - أضف production callback URL:
 *      https://yourapp.com/auth/github/callback
 *
 * ✅ جاهز!
 *
 * 💡 Testing:
 * ----------
 * - يعمل مباشرة (لا يحتاج approval)
 * - يمكن لأي مستخدم GitHub الدخول
 * - مناسب للتطوير والإنتاج
 */

/**
 * 🎯 Best Practices:
 * ==================
 *
 * 1. ✅ استخدم أقل الصلاحيات
 *    - user:email كافية للمصادقة
 *    - لا تطلب repo إلا إذا احتجتها فعلاً
 *
 * 2. ✅ احفظ username
 *    - مفيد للعرض (@username)
 *    - يمكن استخدامه في URLs
 *
 * 3. ✅ تعامل مع Private Emails
 *    - قد لا يُعطى email
 *    - وفر بديل (مثل: noreply email)
 *
 * 4. ✅ Token Security
 *    - لا تُخزن في localStorage
 *    - شفّرها في قاعدة البيانات
 *    - احذفها عند Logout
 *
 * 5. ✅ Webhook Integration
 *    - GitHub يدعم Webhooks
 *    - يمكن استقبال events (push, PR, etc.)
 *    - مفيد للـ CI/CD
 *
 * 6. ✅ User Experience
 *    - أزرار واضحة: "Sign in with GitHub"
 *    - أيقونة GitHub المعروفة
 *    - شرح الصلاحيات المطلوبة
 */
