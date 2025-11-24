/**
 * 🛡️ AUTHENTICATION MIDDLEWARE
 * ============================
 *
 * مجموعة من الـ middleware للتحقق من المصادقة والتفويض
 *
 * 📝 الوظائف:
 * - ensureAuthenticated: التحقق من تسجيل الدخول
 * - ensureGuest: التحقق من عدم تسجيل الدخول
 * - ensureRole: التحقق من الدور (admin, user, etc.)
 * - ensureVerified: التحقق من تفعيل البريد
 * - optionalAuth: مصادقة اختيارية
 */

/**
 * 🔒 التحقق من المصادقة (Session-based)
 * ======================================
 *
 * يتحقق من أن المستخدم مسجل الدخول (عبر session)
 *
 * @param {Object} req - Express request
 * @param {Object} res - Express response
 * @param {Function} next - Express next
 *
 * 📝 الاستخدام:
 * ```javascript
 * router.get('/profile', ensureAuthenticated, (req, res) => {
 *   res.json({ user: req.user });
 * });
 * ```
 */
exports.ensureAuthenticated = (req, res, next) => {
  /**
   * req.isAuthenticated() هي دالة من Passport
   * تُرجع true إذا كان المستخدم مسجل الدخول
   *
   * تتحقق من:
   * 1. وجود session
   * 2. وجود user في الـ session
   * 3. deserialize نجح
   */
  if (req.isAuthenticated()) {
    // ✅ مسجل الدخول
    return next();
  }

  // ❌ غير مسجل الدخول
  // نتحقق: هل طلب API (JSON) أو صفحة عادية؟
  if (req.xhr || req.headers.accept?.indexOf('json') > -1) {
    // طلب API
    return res.status(401).json({
      success: false,
      message: 'يجب تسجيل الدخول أولاً',
      error: 'Unauthorized',
    });
  }

  // طلب صفحة عادية - نُعيد التوجيه للـ login
  req.flash('error', 'يجب تسجيل الدخول للوصول لهذه الصفحة');
  res.redirect('/login');
};

/**
 * 👤 التحقق من عدم المصادقة (Guest only)
 * ========================================
 *
 * يتحقق من أن المستخدم غير مسجل الدخول
 * مفيد لصفحات Login/Register (منع الوصول إذا مسجل مسبقاً)
 *
 * @param {Object} req - Express request
 * @param {Object} res - Express response
 * @param {Function} next - Express next
 *
 * 📝 الاستخدام:
 * ```javascript
 * router.get('/login', ensureGuest, (req, res) => {
 *   res.render('login');
 * });
 * ```
 */
exports.ensureGuest = (req, res, next) => {
  if (!req.isAuthenticated()) {
    // ✅ غير مسجل - يمكنه الدخول
    return next();
  }

  // ❌ مسجل مسبقاً - نُعيد التوجيه للـ dashboard
  if (req.xhr || req.headers.accept?.indexOf('json') > -1) {
    return res.status(403).json({
      success: false,
      message: 'أنت مسجل الدخول مسبقاً',
      error: 'Forbidden',
    });
  }

  res.redirect('/dashboard');
};

/**
 * 👑 التحقق من الدور (Role-based Authorization)
 * ==============================================
 *
 * يتحقق من أن المستخدم لديه دور معين
 *
 * @param {...String} roles - الأدوار المسموحة
 * @returns {Function} Middleware function
 *
 * 📝 الاستخدام:
 * ```javascript
 * // دور واحد
 * router.get('/admin', ensureRole('admin'), (req, res) => {
 *   res.render('admin');
 * });
 *
 * // عدة أدوار
 * router.get('/moderation', ensureRole('admin', 'moderator'), (req, res) => {
 *   res.render('moderation');
 * });
 * ```
 */
exports.ensureRole = (...roles) => {
  return (req, res, next) => {
    // 1️⃣ التحقق: هل مسجل الدخول؟
    if (!req.isAuthenticated()) {
      if (req.xhr || req.headers.accept?.indexOf('json') > -1) {
        return res.status(401).json({
          success: false,
          message: 'يجب تسجيل الدخول أولاً',
          error: 'Unauthorized',
        });
      }
      req.flash('error', 'يجب تسجيل الدخول أولاً');
      return res.redirect('/login');
    }

    // 2️⃣ التحقق: هل لديه الدور المطلوب؟
    const userRole = req.user.role;

    if (roles.includes(userRole)) {
      // ✅ لديه الدور المطلوب
      return next();
    }

    // ❌ ليس لديه الدور المطلوب
    console.log(
      `⚠️ Access denied: User ${req.user.email} (${userRole}) tried to access ${req.path}`
    );

    if (req.xhr || req.headers.accept?.indexOf('json') > -1) {
      return res.status(403).json({
        success: false,
        message: 'ليس لديك صلاحية للوصول',
        error: 'Forbidden',
        required: roles,
        current: userRole,
      });
    }

    req.flash('error', 'ليس لديك صلاحية للوصول لهذه الصفحة');
    res.redirect('/dashboard');
  };
};

/**
 * ✉️ التحقق من تفعيل البريد
 * ===========================
 *
 * يتحقق من أن المستخدم فعّل بريده الإلكتروني
 *
 * @param {Object} req - Express request
 * @param {Object} res - Express response
 * @param {Function} next - Express next
 *
 * 📝 الاستخدام:
 * ```javascript
 * router.post('/post', ensureAuthenticated, ensureVerified, (req, res) => {
 *   // إنشاء منشور
 * });
 * ```
 */
exports.ensureVerified = (req, res, next) => {
  // 1️⃣ التحقق: هل مسجل الدخول؟
  if (!req.isAuthenticated()) {
    if (req.xhr || req.headers.accept?.indexOf('json') > -1) {
      return res.status(401).json({
        success: false,
        message: 'يجب تسجيل الدخول أولاً',
      });
    }
    return res.redirect('/login');
  }

  // 2️⃣ التحقق: هل البريد مُفعّل؟
  if (req.user.isVerified) {
    // ✅ مُفعّل
    return next();
  }

  // ❌ غير مُفعّل
  if (req.xhr || req.headers.accept?.indexOf('json') > -1) {
    return res.status(403).json({
      success: false,
      message: 'يجب تفعيل بريدك الإلكتروني أولاً',
      error: 'Email not verified',
    });
  }

  req.flash('error', 'يجب تفعيل بريدك الإلكتروني للمتابعة');
  res.redirect('/verify-email');
};

/**
 * 🔓 مصادقة اختيارية (Optional Authentication)
 * ============================================
 *
 * يحاول المصادقة، لكن لا يفشل إذا لم تنجح
 * مفيد للصفحات التي تعمل للجميع لكن تُظهر محتوى إضافي للمسجلين
 *
 * @param {Object} req - Express request
 * @param {Object} res - Express response
 * @param {Function} next - Express next
 *
 * 📝 الاستخدام:
 * ```javascript
 * router.get('/home', optionalAuth, (req, res) => {
 *   // req.user موجود إذا مسجل، null إذا لا
 *   res.render('home', { user: req.user });
 * });
 * ```
 */
exports.optionalAuth = (req, res, next) => {
  // إذا مسجل الدخول، req.user سيكون موجود
  // إذا لا، req.user = undefined
  // نمر في كلا الحالتين
  next();
};

/**
 * 🎫 التحقق من JWT Token
 * =======================
 *
 * يتحقق من JWT token في Authorization header
 * يستخدم Passport JWT Strategy
 *
 * @param {Object} req - Express request
 * @param {Object} res - Express response
 * @param {Function} next - Express next
 *
 * 📝 الاستخدام:
 * ```javascript
 * router.get('/api/profile', ensureJWT, (req, res) => {
 *   res.json({ user: req.user });
 * });
 * ```
 */
exports.ensureJWT = (req, res, next) => {
  const passport = require('passport');

  /**
   * passport.authenticate مع { session: false }
   * - لا نُنشئ session
   * - JWT هو Stateless
   */
  passport.authenticate('jwt', { session: false }, (err, user, info) => {
    if (err) {
      // خطأ في السيرفر
      return res.status(500).json({
        success: false,
        message: 'خطأ في التحقق من الـ token',
      });
    }

    if (!user) {
      // Token غير صالح أو منتهي
      return res.status(401).json({
        success: false,
        message: info?.message || 'Token غير صالح',
        error: 'Unauthorized',
      });
    }

    // ✅ Token صالح
    req.user = user;
    next();
  })(req, res, next);
};

/**
 * 🔄 مصادقة مُدمجة (Session أو JWT)
 * ==================================
 *
 * يقبل Session أو JWT
 * مفيد للـ APIs التي تعمل من Browser و Mobile
 *
 * @param {Object} req - Express request
 * @param {Object} res - Express response
 * @param {Function} next - Express next
 *
 * 📝 الاستخدام:
 * ```javascript
 * router.get('/api/profile', ensureAuth, (req, res) => {
 *   // يعمل مع Session أو JWT
 *   res.json({ user: req.user });
 * });
 * ```
 */
exports.ensureAuth = (req, res, next) => {
  // 1️⃣ تحقق من Session أولاً
  if (req.isAuthenticated()) {
    return next();
  }

  // 2️⃣ تحقق من JWT
  const passport = require('passport');

  passport.authenticate('jwt', { session: false }, (err, user, info) => {
    if (err || !user) {
      return res.status(401).json({
        success: false,
        message: 'يجب تسجيل الدخول',
        error: 'Unauthorized',
      });
    }

    req.user = user;
    next();
  })(req, res, next);
};

/**
 * 📚 ملاحظات عن Authorization:
 * ============================
 *
 * 1️⃣ Authentication vs Authorization:
 * -----------------------------------
 *
 * Authentication (المصادقة):
 * - من أنت؟
 * - تسجيل الدخول
 * - التحقق من الهوية
 *
 * Authorization (التفويض):
 * - ماذا يمكنك أن تفعل؟
 * - الصلاحيات
 * - الأدوار (Roles)
 *
 * 2️⃣ Role-Based Access Control (RBAC):
 * ------------------------------------
 *
 * الأدوار الشائعة:
 * - user: مستخدم عادي
 * - moderator: مشرف
 * - admin: مسؤول
 * - superadmin: مسؤول عام
 *
 * يمكن توسيعها:
 * - author: كاتب
 * - editor: محرر
 * - subscriber: مشترك
 *
 * 3️⃣ Permission-Based (أكثر دقة):
 * -------------------------------
 *
 * بدلاً من roles، استخدم permissions:
 * ```javascript
 * user.permissions = ['post:create', 'post:edit', 'comment:delete'];
 *
 * function ensurePermission(permission) {
 *   return (req, res, next) => {
 *     if (req.user.permissions.includes(permission)) {
 *       return next();
 *     }
 *     res.status(403).json({ error: 'Forbidden' });
 *   };
 * }
 *
 * // الاستخدام
 * router.delete('/post/:id', ensurePermission('post:delete'), ...);
 * ```
 *
 * 💡 مكتبات مفيدة:
 * - accesscontrol: RBAC و ABAC
 * - casl: Permission management
 * - casbin: Authorization library
 *
 * 4️⃣ Attribute-Based Access Control (ABAC):
 * -----------------------------------------
 *
 * أكثر مرونة - يعتمد على attributes:
 * ```javascript
 * // يمكن التعديل إذا:
 * // - أنت المؤلف
 * // - أو admin
 * // - والمنشور ليس مؤرشف
 *
 * if (
 *   req.user.id === post.authorId ||
 *   req.user.role === 'admin'
 * ) {
 *   if (!post.archived) {
 *     // سماح بالتعديل
 *   }
 * }
 * ```
 *
 * 5️⃣ Security Best Practices:
 * ---------------------------
 *
 * ✅ Principle of Least Privilege
 * - أعط أقل الصلاحيات الممكنة
 * - لا تجعل الجميع admins!
 *
 * ✅ Defense in Depth
 * - تحقق في middleware
 * - تحقق في controller
 * - تحقق في database queries
 *
 * ✅ Logging
 * - سجّل محاولات الوصول المرفوضة
 * - مفيد للأمان والـ debugging
 *
 * ✅ Clear Error Messages
 * - للمطورين: رسائل تفصيلية
 * - للمستخدمين: رسائل عامة (لا تكشف معلومات)
 *
 * 6️⃣ Testing Authorization:
 * -------------------------
 *
 * اختبر:
 * - ✅ المستخدم المسموح له يمكنه الدخول
 * - ✅ المستخدم غير المسموح له يُرفض
 * - ✅ غير المسجل يُرفض
 * - ✅ Role غير صحيح يُرفض
 * - ✅ Token منتهي يُرفض
 */
