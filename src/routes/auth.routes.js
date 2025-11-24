/**
 * 🛣️ AUTHENTICATION ROUTES
 * ========================
 *
 * جميع مسارات المصادقة والتفويض
 *
 * المسارات:
 * - POST /auth/register - تسجيل جديد
 * - POST /auth/login - تسجيل الدخول
 * - POST /auth/logout - تسجيل الخروج
 * - GET /auth/profile - الملف الشخصي
 * - PUT /auth/profile - تحديث الملف الشخصي
 * - PUT /auth/change-password - تغيير كلمة المرور
 *
 * OAuth Routes:
 * - GET /auth/google - بدء OAuth مع Google
 * - GET /auth/google/callback - Callback من Google
 * - GET /auth/facebook - بدء OAuth مع Facebook
 * - GET /auth/facebook/callback - Callback من Facebook
 * - GET /auth/github - بدء OAuth مع GitHub
 * - GET /auth/github/callback - Callback من GitHub
 */

const express = require('express');
const router = express.Router();
const passport = require('passport');
const authController = require('../controllers/authController');
const {
  ensureAuthenticated,
  ensureGuest,
  ensureAuth,
} = require('../middleware/auth');

// ═══════════════════════════════════════════════════════════════
// 📝 LOCAL AUTHENTICATION (Username & Password)
// ═══════════════════════════════════════════════════════════════

/**
 * 📝 تسجيل مستخدم جديد
 * POST /auth/register
 * Public
 */
router.post('/register', ensureGuest, authController.register);

/**
 * 🚪 تسجيل الدخول
 * POST /auth/login
 * Public
 *
 * 💡 استخدام Passport Middleware:
 * ===============================
 *
 * passport.authenticate('local', options)
 *
 * Options:
 * - successRedirect: إعادة توجيه عند النجاح
 * - failureRedirect: إعادة توجيه عند الفشل
 * - failureFlash: عرض رسائل الخطأ
 * - session: true/false (إنشاء session؟)
 *
 * أو استخدام Custom Callback:
 * passport.authenticate('local', (err, user, info) => { ... })
 */
router.post(
  '/login',
  ensureGuest,
  passport.authenticate('local', {
    session: true, // إنشاء session
    failureFlash: false, // لا نستخدم flash messages في API
  }),
  authController.login
);

/**
 * 🚪 تسجيل الخروج
 * POST /auth/logout
 * Private
 */
router.post('/logout', ensureAuthenticated, authController.logout);

/**
 * 👤 الملف الشخصي
 * GET /auth/profile
 * Private
 *
 * 💡 يدعم Session و JWT:
 * =====================
 *
 * ensureAuth يتحقق من:
 * 1. Session (من Cookie)
 * 2. JWT (من Authorization header)
 *
 * مفيد للـ APIs التي تخدم Web و Mobile
 */
router.get('/profile', ensureAuth, authController.getProfile);

/**
 * ✏️ تحديث الملف الشخصي
 * PUT /auth/profile
 * Private
 */
router.put('/profile', ensureAuth, authController.updateProfile);

/**
 * 🔑 تغيير كلمة المرور
 * PUT /auth/change-password
 * Private
 */
router.put('/change-password', ensureAuth, authController.changePassword);

// ═══════════════════════════════════════════════════════════════
// 🌐 GOOGLE OAUTH AUTHENTICATION
// ═══════════════════════════════════════════════════════════════

/**
 * 🌐 بدء تسجيل الدخول بـ Google
 * GET /auth/google
 * Public
 *
 * 💡 كيف يعمل؟
 * ===========
 * 1. المستخدم يزور هذا المسار
 * 2. Passport يُعيد التوجيه لصفحة Google
 * 3. Google تطلب من المستخدم الموافقة
 * 4. Google تُعيد التوجيه لـ /auth/google/callback
 *
 * Scope:
 * - profile: الاسم، الصورة
 * - email: البريد الإلكتروني
 */
router.get(
  '/google',
  passport.authenticate('google', {
    scope: ['profile', 'email'],
    session: true,
  })
);

/**
 * 🔄 Google Callback
 * GET /auth/google/callback
 *
 * Google يُعيد التوجيه هنا بعد موافقة المستخدم
 */
router.get(
  '/google/callback',
  passport.authenticate('google', {
    failureRedirect: '/login',
    session: true,
  }),
  authController.oauthSuccess
);

// ═══════════════════════════════════════════════════════════════
// 📘 FACEBOOK OAUTH AUTHENTICATION
// ═══════════════════════════════════════════════════════════════

/**
 * 📘 بدء تسجيل الدخول بـ Facebook
 * GET /auth/facebook
 * Public
 */
router.get(
  '/facebook',
  passport.authenticate('facebook', {
    scope: ['email', 'public_profile'],
    session: true,
  })
);

/**
 * 🔄 Facebook Callback
 * GET /auth/facebook/callback
 */
router.get(
  '/facebook/callback',
  passport.authenticate('facebook', {
    failureRedirect: '/login',
    session: true,
  }),
  authController.oauthSuccess
);

// ═══════════════════════════════════════════════════════════════
// 🐙 GITHUB OAUTH AUTHENTICATION
// ═══════════════════════════════════════════════════════════════

/**
 * 🐙 بدء تسجيل الدخول بـ GitHub
 * GET /auth/github
 * Public
 */
router.get(
  '/github',
  passport.authenticate('github', {
    scope: ['user:email', 'read:user'],
    session: true,
  })
);

/**
 * 🔄 GitHub Callback
 * GET /auth/github/callback
 */
router.get(
  '/github/callback',
  passport.authenticate('github', {
    failureRedirect: '/login',
    session: true,
  }),
  authController.oauthSuccess
);

// ═══════════════════════════════════════════════════════════════
// 🔍 UTILITY ROUTES (للتطوير والاختبار)
// ═══════════════════════════════════════════════════════════════

/**
 * ✅ التحقق من حالة المصادقة
 * GET /auth/check
 * Public
 *
 * مفيد لـ:
 * - SPAs للتحقق من تسجيل الدخول عند التحميل
 * - Debugging
 */
router.get('/check', (req, res) => {
  res.json({
    isAuthenticated: req.isAuthenticated(),
    user: req.isAuthenticated()
      ? {
          id: req.user._id,
          name: req.user.name,
          email: req.user.email,
          role: req.user.role,
        }
      : null,
  });
});

/**
 * 🧪 اختبار المصادقة
 * GET /auth/test
 * Private
 *
 * للتأكد أن middleware يعمل
 */
router.get('/test', ensureAuth, (req, res) => {
  res.json({
    success: true,
    message: 'أنت مصادق بنجاح!',
    user: req.user,
  });
});

module.exports = router;

/**
 * 📚 ملاحظات عن Routing:
 * ======================
 *
 * 1️⃣ Middleware Order:
 * --------------------
 * الترتيب مهم!
 *
 * ❌ خطأ:
 * router.post('/login',
 *   authController.login,  // سيُستدعى بدون مصادقة!
 *   passport.authenticate('local')
 * );
 *
 * ✅ صحيح:
 * router.post('/login',
 *   passport.authenticate('local'),
 *   authController.login  // يُستدعى بعد نجاح المصادقة
 * );
 *
 * 2️⃣ Custom Callback:
 * -------------------
 * للتحكم الكامل:
 *
 * ```javascript
 * router.post('/login', (req, res, next) => {
 *   passport.authenticate('local', (err, user, info) => {
 *     if (err) return next(err);
 *     if (!user) return res.status(401).json({ error: info.message });
 *
 *     req.logIn(user, (err) => {
 *       if (err) return next(err);
 *       return res.json({ success: true, user });
 *     });
 *   })(req, res, next);
 * });
 * ```
 *
 * 3️⃣ OAuth Scopes:
 * ----------------
 * كل provider له scopes مختلفة
 *
 * Google:
 * - profile
 * - email
 * - openid
 * - https://www.googleapis.com/auth/...
 *
 * Facebook:
 * - email
 * - public_profile
 * - user_friends
 * - user_posts
 *
 * GitHub:
 * - user
 * - user:email
 * - read:user
 * - repo
 * - gist
 *
 * 💡 اطلب فقط ما تحتاجه!
 *
 * 4️⃣ Error Handling:
 * ------------------
 *
 * يمكن إضافة error handler:
 * ```javascript
 * router.use((err, req, res, next) => {
 *   console.error('Auth Route Error:', err);
 *   res.status(500).json({
 *     success: false,
 *     message: 'خطأ في المصادقة'
 *   });
 * });
 * ```
 *
 * 5️⃣ Rate Limiting:
 * -----------------
 *
 * يُفضل إضافة rate limiting على routes الحساسة:
 * ```javascript
 * const rateLimit = require('express-rate-limit');
 *
 * const loginLimiter = rateLimit({
 *   windowMs: 15 * 60 * 1000, // 15 دقيقة
 *   max: 5, // 5 محاولات
 *   message: 'محاولات كثيرة. حاول لاحقاً'
 * });
 *
 * router.post('/login', loginLimiter, ...);
 * ```
 *
 * 6️⃣ API Versioning:
 * ------------------
 *
 * للمشاريع الكبيرة:
 * ```javascript
 * // v1/auth.routes.js
 * router.post('/login', ...);
 *
 * // v2/auth.routes.js
 * router.post('/login', ...);
 *
 * // server.js
 * app.use('/api/v1/auth', v1AuthRoutes);
 * app.use('/api/v2/auth', v2AuthRoutes);
 * ```
 *
 * 7️⃣ Documentation:
 * -----------------
 *
 * استخدم Swagger/OpenAPI:
 * ```javascript
 * /**
 *  * @swagger
 *  * /auth/login:
 *  *   post:
 *  *     summary: تسجيل الدخول
 *  *     requestBody:
 *  *       required: true
 *  *       content:
 *  *         application/json:
 *  *           schema:
 *  *             type: object
 *  *             properties:
 *  *               email:
 *  *                 type: string
 *  *               password:
 *  *                 type: string
 *  *     responses:
 *  *       200:
 *  *         description: نجح تسجيل الدخول
 *  * /
 * ```
 */
