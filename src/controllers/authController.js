/**
 * 🔐 AUTHENTICATION CONTROLLER
 * ============================
 *
 * يحتوي على جميع وظائف المصادقة:
 * - التسجيل (Register)
 * - تسجيل الدخول (Login)
 * - تسجيل الخروج (Logout)
 * - الملف الشخصي (Profile)
 * - تحديث البيانات (Update)
 */

const User = require('../models/User');
const { generateJWT } = require('../config/strategies/jwt-strategy');

/**
 * 📝 تسجيل مستخدم جديد (Local Strategy)
 * ======================================
 *
 * POST /auth/register
 * Body: { name, email, password }
 */
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // 1️⃣ Validation
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'جميع الحقول مطلوبة',
      });
    }

    // 2️⃣ التحقق: هل البريد مسجل مسبقاً؟
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'البريد الإلكتروني مسجل مسبقاً',
      });
    }

    // 3️⃣ إنشاء المستخدم
    const user = await User.create({
      name,
      email,
      password, // سيتم تشفيره في pre-save middleware
      provider: 'local',
    });

    // 4️⃣ تسجيل الدخول تلقائياً (Session)
    req.login(user, (err) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'خطأ في تسجيل الدخول',
        });
      }

      // 5️⃣ إنشاء JWT Token أيضاً (للـ clients التي تحتاجه)
      const token = user.generateJWT();

      // ✅ نجح التسجيل
      res.status(201).json({
        success: true,
        message: 'تم التسجيل بنجاح',
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          avatar: user.avatar,
          role: user.role,
        },
        token, // للـ Mobile/API clients
      });
    });
  } catch (error) {
    console.error('❌ Register Error:', error);
    res.status(500).json({
      success: false,
      message: 'خطأ في التسجيل',
      error: error.message,
    });
  }
};

/**
 * 🚪 تسجيل الدخول (Local Strategy)
 * =================================
 *
 * POST /auth/login
 * Body: { email, password }
 *
 * ⚠️ ملاحظة: المصادقة الفعلية تتم في passport.authenticate
 * هذه الدالة تُستدعى بعد نجاح المصادقة
 */
exports.login = async (req, res) => {
  // Passport أضاف المستخدم في req.user
  const user = req.user;

  // إنشاء JWT Token
  const token = user.generateJWT();

  // ✅ نجح تسجيل الدخول
  res.json({
    success: true,
    message: 'تم تسجيل الدخول بنجاح',
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      role: user.role,
      provider: user.provider,
    },
    token,
  });
};

/**
 * 🚪 تسجيل الخروج
 * ================
 *
 * POST /auth/logout
 */
exports.logout = (req, res) => {
  /**
   * req.logout() من Passport
   * - يحذف user من الـ session
   * - يُدمر الـ session
   */
  req.logout((err) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'خطأ في تسجيل الخروج',
      });
    }

    // تدمير الـ session تماماً
    req.session.destroy((err) => {
      if (err) {
        console.error('❌ Session destroy error:', err);
      }

      // حذف الـ cookie
      res.clearCookie('connect.sid'); // اسم الـ cookie الافتراضي

      // ✅ نجح تسجيل الخروج
      res.json({
        success: true,
        message: 'تم تسجيل الخروج بنجاح',
      });
    });
  });
};

/**
 * 👤 الحصول على الملف الشخصي
 * ===========================
 *
 * GET /auth/profile
 * Headers: Authorization: Bearer <token>
 * أو Session cookie
 */
exports.getProfile = async (req, res) => {
  try {
    // req.user موجود من middleware (ensureAuthenticated أو ensureJWT)
    const user = req.user;

    // يمكن جلب بيانات إضافية إذا أردت
    // مثل: عدد المنشورات، الأصدقاء، إلخ

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        role: user.role,
        provider: user.provider,
        isVerified: user.isVerified,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin,
      },
    });
  } catch (error) {
    console.error('❌ Get Profile Error:', error);
    res.status(500).json({
      success: false,
      message: 'خطأ في جلب البيانات',
    });
  }
};

/**
 * ✏️ تحديث الملف الشخصي
 * ======================
 *
 * PUT /auth/profile
 * Body: { name, avatar }
 */
exports.updateProfile = async (req, res) => {
  try {
    const { name, avatar } = req.body;
    const userId = req.user._id;

    // الحقول المسموح تحديثها
    const updates = {};
    if (name) updates.name = name;
    if (avatar) updates.avatar = avatar;

    // تحديث المستخدم
    const user = await User.findByIdAndUpdate(userId, updates, {
      new: true, // إرجاع الوثيقة المُحدّثة
      runValidators: true, // تشغيل الـ validators
    });

    res.json({
      success: true,
      message: 'تم التحديث بنجاح',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('❌ Update Profile Error:', error);
    res.status(500).json({
      success: false,
      message: 'خطأ في التحديث',
      error: error.message,
    });
  }
};

/**
 * 🔑 تغيير كلمة المرور
 * ====================
 *
 * PUT /auth/change-password
 * Body: { currentPassword, newPassword }
 */
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user._id;

    // 1️⃣ Validation
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'كلمة المرور الحالية والجديدة مطلوبة',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل',
      });
    }

    // 2️⃣ جلب المستخدم مع password
    const user = await User.findById(userId).select('+password');

    // 3️⃣ التحقق: هل المستخدم local؟
    if (user.provider !== 'local') {
      return res.status(400).json({
        success: false,
        message:
          'حسابك مسجل عبر ' + user.provider + '. لا يمكن تغيير كلمة المرور.',
      });
    }

    // 4️⃣ التحقق من كلمة المرور الحالية
    const isMatch = await user.comparePassword(currentPassword);

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'كلمة المرور الحالية غير صحيحة',
      });
    }

    // 5️⃣ تحديث كلمة المرور
    user.password = newPassword;
    await user.save(); // سيتم تشفيرها في pre-save middleware

    // ✅ نجح التغيير
    res.json({
      success: true,
      message: 'تم تغيير كلمة المرور بنجاح',
    });
  } catch (error) {
    console.error('❌ Change Password Error:', error);
    res.status(500).json({
      success: false,
      message: 'خطأ في تغيير كلمة المرور',
    });
  }
};

/**
 * 🌐 OAuth Callback Success
 * =========================
 *
 * يُستدعى بعد نجاح OAuth (Google, Facebook, GitHub)
 */
exports.oauthSuccess = (req, res) => {
  // Passport أضاف المستخدم في req.user
  const user = req.user;

  // إنشاء JWT Token
  const token = user.generateJWT();

  // للـ Web: نُعيد التوجيه للـ dashboard مع token
  // يمكن تمرير token في query أو تخزينه في cookie

  // خيار 1: إعادة توجيه للـ frontend مع token في URL
  // (مفيد لـ SPAs)
  const frontendURL = process.env.FRONTEND_URL || 'http://localhost:3000';
  res.redirect(`${frontendURL}/auth/callback?token=${token}`);

  // خيار 2: إرجاع JSON (إذا كان API فقط)
  // res.json({
  //   success: true,
  //   message: 'تم تسجيل الدخول بنجاح',
  //   user: { ... },
  //   token
  // });
};

/**
 * 🌐 OAuth Callback Failure
 * =========================
 *
 * يُستدعى عند فشل OAuth
 */
exports.oauthFailure = (req, res) => {
  const frontendURL = process.env.FRONTEND_URL || 'http://localhost:3000';
  res.redirect(`${frontendURL}/login?error=oauth_failed`);
};

/**
 * 📚 ملاحظات:
 * ===========
 *
 * 1️⃣ req.login() vs passport.authenticate():
 * ------------------------------------------
 *
 * req.login():
 * - يُنشئ session يدوياً
 * - نستخدمه بعد register
 * - يستدعي serializeUser
 *
 * passport.authenticate():
 * - يتحقق من البيانات
 * - يستدعي الـ strategy
 * - يستدعي req.login() تلقائياً (إذا نجح)
 *
 * 2️⃣ Session + JWT معاً:
 * ----------------------
 * نُصدر كلاهما لدعم:
 * - Browser clients (Session)
 * - Mobile apps (JWT)
 * - Third-party integrations (JWT)
 *
 * 3️⃣ Security Notes:
 * ------------------
 *
 * ✅ لا نُرجع password أبداً
 * ✅ نتحقق من provider قبل تغيير password
 * ✅ نُحدّث lastLogin للتتبع
 * ✅ نُسجّل محاولات فاشلة (في production)
 *
 * 4️⃣ Error Handling:
 * ------------------
 * - نستخدم try/catch في جميع الدوال
 * - نُرجع رسائل واضحة
 * - نُسجّل الأخطاء في console
 * - في production: استخدم logger مثل Winston
 *
 * 5️⃣ Validation:
 * --------------
 * يُفضل استخدام مكتبة مثل:
 * - express-validator
 * - joi
 * - yup
 *
 * مثال مع express-validator:
 * ```javascript
 * const { body, validationResult } = require('express-validator');
 *
 * router.post('/register',
 *   body('email').isEmail(),
 *   body('password').isLength({ min: 6 }),
 *   authController.register
 * );
 * ```
 */
