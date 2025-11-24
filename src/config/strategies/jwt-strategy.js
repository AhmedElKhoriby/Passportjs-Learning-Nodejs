/**
 * 🎫 JWT STRATEGY (Token-Based Authentication)
 * =============================================
 *
 * استراتيجية المصادقة بـ JWT (JSON Web Token)
 *
 * 📝 كيف تعمل؟
 * 1. المستخدم يسجل الدخول → نُصدر JWT token
 * 2. يُخزن Token في الـ client (localStorage, cookie, etc.)
 * 3. يُرسل Token في header مع كل request
 * 4. Passport يفك تشفير Token ويتحقق منه
 * 5. إذا صالح → req.user يحتوي على بيانات المستخدم
 *
 * 💡 متى نستخدمها؟
 * - REST APIs
 * - تطبيقات Mobile
 * - Single Page Applications (SPAs)
 * - Microservices
 * - عندما لا نريد Sessions (Stateless)
 *
 * ✅ المميزات:
 * - Stateless: لا تحتاج sessions في السيرفر
 * - Scalability: سهل التوسع (Load Balancing)
 * - Cross-domain: يعمل عبر domains مختلفة
 * - Mobile-friendly: مناسب للتطبيقات المحمولة
 *
 * ❌ العيوب:
 * - لا يمكن إلغاء Token قبل انتهائه (بدون blacklist)
 * - حجم Token أكبر من Session ID
 * - يجب حماية Token في الـ client
 */

const JwtStrategy = require('passport-jwt').Strategy;
const ExtractJwt = require('passport-jwt').ExtractJwt;
const User = require('../models/User');

/**
 * تكوين JWT Strategy
 *
 * @param {Object} passport - كائن Passport
 */
module.exports = function (passport) {
  // 📋 الخيارات (Options)
  const options = {
    /**
     * 🔍 jwtFromRequest: كيف نستخرج الـ Token من الـ request؟
     *
     * الخيارات:
     * 1. من Authorization header (الأكثر شيوعاً):
     *    Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
     *
     * 2. من Query Parameter:
     *    /api/profile?token=eyJhbGc...
     *
     * 3. من Cookie:
     *    Cookie: jwt=eyJhbGc...
     *
     * 4. من Body:
     *    { token: 'eyJhbGc...' }
     */
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),

    /**
     * 🔐 secretOrKey: المفتاح السري لفك التشفير
     *
     * ⚠️ مهم جداً:
     * - يجب أن يكون نفس المفتاح المستخدم في التشفير
     * - لا تكشفه أبداً (استخدم .env)
     * - يُفضل أن يكون طويل وعشوائي
     * - مثال: openssl rand -base64 64
     */
    secretOrKey: process.env.JWT_SECRET,

    /**
     * 📝 issuer: من أصدر الـ Token؟ (اختياري)
     * للتحقق من أن الـ Token صادر من تطبيقك
     */
    // issuer: 'your-app-name',

    /**
     * 👥 audience: لمن هذا الـ Token؟ (اختياري)
     * للتحقق من أن الـ Token مُصمم لتطبيقك
     */
    // audience: 'your-app-users',

    /**
     * 🔄 passReqToCallback: هل نريد req في الـ callback؟
     * مفيد لاستخدام req.params أو req.headers
     */
    passReqToCallback: false,
  };

  /**
   * تعريف الاستراتيجية
   */
  passport.use(
    'jwt', // اسم الاستراتيجية
    new JwtStrategy(options, async (jwt_payload, done) => {
      /**
       * 🔍 Verify Callback
       * ==================
       *
       * jwt_payload يحتوي على البيانات المشفرة في الـ Token
       *
       * مثال على jwt_payload:
       * {
       *   id: '507f1f77bcf86cd799439011',
       *   email: 'user@example.com',
       *   role: 'user',
       *   iat: 1609459200,  // Issued At (وقت الإصدار)
       *   exp: 1610064000   // Expiration (وقت الانتهاء)
       * }
       *
       * @param {Object} jwt_payload - البيانات من الـ Token
       * @param {Function} done - Callback للإرجاع
       */

      try {
        // 1️⃣ استخراج الـ ID من الـ payload
        const userId = jwt_payload.id;

        // 2️⃣ البحث عن المستخدم في قاعدة البيانات
        const user = await User.findById(userId);

        // 3️⃣ التحقق: هل المستخدم موجود؟
        if (!user) {
          // الـ Token صالح، لكن المستخدم غير موجود
          // (ربما تم حذف الحساب)
          return done(null, false, {
            message: 'المستخدم غير موجود',
          });
        }

        // 4️⃣ تحديثات إضافية (اختياري)
        // مثل: تحديث lastLogin
        user.lastLogin = Date.now();
        await user.save();

        // ✅ نجح التحقق!
        // الآن req.user = user
        return done(null, user);
      } catch (error) {
        // ❌ خطأ في السيرفر
        console.error('❌ JWT Strategy Error:', error);
        return done(error, false);
      }
    })
  );

  /**
   * 💡 ملاحظة مهمة عن Serialize/Deserialize:
   * ========================================
   *
   * JWT Strategy لا تحتاج serialize/deserialize!
   *
   * لماذا؟
   * - لأن JWT Stateless (لا sessions)
   * - كل المعلومات في الـ Token نفسه
   * - لا نخزن شيء في السيرفر
   *
   * serialize/deserialize فقط لـ Session-based authentication
   */
};

/**
 * 🔧 دالة مساعدة: إنشاء JWT Token
 * =================================
 *
 * ⚠️ هذه الدالة ليست جزء من Passport
 * نستخدمها في الـ controller عند تسجيل الدخول
 *
 * @param {Object} user - كائن المستخدم
 * @returns {String} - JWT Token
 *
 * 📝 الاستخدام:
 * const token = generateJWT(user);
 * res.json({ token });
 */
function generateJWT(user) {
  const jwt = require('jsonwebtoken');

  return jwt.sign(
    {
      // 📦 Payload: البيانات المُشفرة
      id: user._id,
      email: user.email,
      role: user.role,

      /**
       * ⚠️ لا تضع معلومات حساسة!
       * ❌ password
       * ❌ أرقام بطاقات ائتمان
       * ❌ معلومات شخصية حساسة
       *
       * 💡 لماذا؟
       * - الـ Token مشفر لكن ليس محمي
       * - يمكن فك تشفيره بسهولة (jwt.io)
       * - التوقيع فقط يمنع التعديل
       */
    },
    process.env.JWT_SECRET,
    {
      // ⏰ خيارات إضافية
      expiresIn: process.env.JWT_EXPIRE || '7d',
      issuer: 'passportjs-tutorial',
      audience: 'api-users',
    }
  );
}

/**
 * 🔒 Security Best Practices:
 * ===========================
 *
 * 1️⃣ التوقيع (Signature):
 * -----------------------
 * - JWT يتكون من 3 أجزاء: Header.Payload.Signature
 * - Signature يمنع التعديل
 * - حتى لو عُدّل الـ Payload، Signature لن يطابق
 *
 * 2️⃣ الانتهاء (Expiration):
 * -------------------------
 * - دائماً ضع expiresIn
 * - قصير للتطبيقات الحساسة (15 min)
 * - طويل للتطبيقات العادية (7 days)
 * - استخدم Refresh Tokens للتطبيقات الحساسة
 *
 * 3️⃣ الإلغاء (Revocation):
 * ------------------------
 * JWT لا يمكن إلغاؤه مباشرة!
 *
 * الحلول:
 * أ. Short expiration + Refresh Token
 * ب. Blacklist في قاعدة البيانات
 * ج. Token Version في User model
 *
 * مثال على Blacklist:
 * ```javascript
 * // عند Logout
 * await TokenBlacklist.create({
 *   token: token,
 *   expiresAt: jwt_payload.exp
 * });
 *
 * // عند التحقق
 * const isBlacklisted = await TokenBlacklist.findOne({ token });
 * if (isBlacklisted) {
 *   return done(null, false);
 * }
 * ```
 *
 * 4️⃣ التخزين في Client:
 * ----------------------
 *
 * ❌ localStorage (عرضة لـ XSS):
 * localStorage.setItem('token', token);
 *
 * ✅ httpOnly Cookie (أفضل):
 * res.cookie('jwt', token, {
 *   httpOnly: true,     // لا يمكن الوصول له بـ JavaScript
 *   secure: true,       // HTTPS فقط
 *   sameSite: 'strict', // حماية من CSRF
 *   maxAge: 7 * 24 * 60 * 60 * 1000
 * });
 *
 * 5️⃣ HTTPS:
 * ---------
 * - دائماً استخدم HTTPS في production
 * - JWT عبر HTTP يمكن اعتراضه
 *
 * 6️⃣ Rate Limiting:
 * -----------------
 * - حدّد عدد الـ requests per user
 * - لمنع Brute Force attacks
 */

/**
 * 🔄 مقارنة: JWT vs Session
 * ==========================
 *
 * | الميزة           | JWT                | Session           |
 * |------------------|--------------------|--------------------|
 * | Storage          | Client-side        | Server-side        |
 * | Scalability      | ⭐⭐⭐⭐⭐        | ⭐⭐⭐            |
 * | Revocation       | صعب                | سهل                |
 * | Size             | كبير (~1KB)        | صغير (32 bytes)    |
 * | Cross-domain     | سهل                | معقد               |
 * | Mobile Apps      | ⭐⭐⭐⭐⭐        | ⭐⭐               |
 * | Database Queries | أقل                | أكثر               |
 * | Security         | يعتمد على التطبيق | يعتمد على التطبيق |
 *
 * 💡 متى تستخدم أيهما؟
 *
 * استخدم JWT إذا:
 * ✅ تبني API
 * ✅ تطبيق Mobile
 * ✅ Microservices
 * ✅ Cross-domain requests
 *
 * استخدم Session إذا:
 * ✅ تطبيق Web تقليدي
 * ✅ Same-origin فقط
 * ✅ تحتاج Revocation فوري
 * ✅ تطبيق صغير بسيط
 */

module.exports.generateJWT = generateJWT;
