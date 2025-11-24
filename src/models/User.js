/**
 * 🔐 USER MODEL
 * =============
 *
 * هذا النموذج يمثل المستخدم في قاعدة البيانات
 *
 * 📝 الحقول:
 * - email: البريد الإلكتروني (فريد)
 * - password: كلمة المرور (مشفرة)
 * - name: الاسم
 * - avatar: صورة الملف الشخصي
 * - provider: طريقة التسجيل (local, google, facebook, etc.)
 * - providerId: ID من المزود (لـ OAuth)
 * - role: دور المستخدم (user, admin)
 * - isVerified: هل البريد مُفعّل؟
 * - resetPasswordToken: رمز استعادة كلمة المرور
 * - resetPasswordExpire: وقت انتهاء الرمز
 *
 * 🔧 الميثودات (Methods):
 * - comparePassword: مقارنة كلمة المرور
 * - generateJWT: إنشاء JWT Token
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// 📋 تعريف الـ Schema
const userSchema = new mongoose.Schema(
  {
    // البريد الإلكتروني
    email: {
      type: String,
      required: [true, 'البريد الإلكتروني مطلوب'],
      unique: true, // فريد - لا يمكن تكراره
      lowercase: true, // تحويل لأحرف صغيرة تلقائياً
      trim: true, // إزالة المسافات من البداية والنهاية
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'صيغة البريد الإلكتروني غير صحيحة',
      ],
    },

    // كلمة المرور (للـ local strategy فقط)
    password: {
      type: String,
      // required فقط إذا كان provider = 'local'
      // سنتحقق من ذلك في middleware
      minlength: [6, 'كلمة المرور يجب أن تكون 6 أحرف على الأقل'],
      select: false, // لا تُرجع عند الاستعلام (للأمان)
    },

    // الاسم
    name: {
      type: String,
      required: [true, 'الاسم مطلوب'],
      trim: true,
      maxlength: [50, 'الاسم لا يجب أن يتجاوز 50 حرف'],
    },

    // صورة الملف الشخصي
    avatar: {
      type: String,
      default:
        'https://ui-avatars.com/api/?name=User&background=4F46E5&color=fff',
    },

    // طريقة التسجيل
    provider: {
      type: String,
      enum: ['local', 'google', 'facebook', 'github'],
      default: 'local',
    },

    // ID من المزود (Google ID, Facebook ID, etc.)
    providerId: {
      type: String,
      default: null,
    },

    // دور المستخدم
    role: {
      type: String,
      enum: ['user', 'admin', 'moderator'],
      default: 'user',
    },

    // هل البريد مُفعّل؟
    isVerified: {
      type: Boolean,
      default: false,
    },

    // رمز استعادة كلمة المرور
    resetPasswordToken: String,
    resetPasswordExpire: Date,

    // تاريخ آخر تسجيل دخول
    lastLogin: {
      type: Date,
      default: Date.now,
    },
  },
  {
    // إضافة timestamps تلقائياً (createdAt, updatedAt)
    timestamps: true,

    // تخصيص الـ JSON output
    toJSON: {
      // حذف حقول معينة عند تحويل لـ JSON
      transform: function (doc, ret) {
        delete ret.password;
        delete ret.__v;
        delete ret.resetPasswordToken;
        delete ret.resetPasswordExpire;
        return ret;
      },
    },
  }
);

/**
 * 🔒 MIDDLEWARE: تشفير كلمة المرور قبل الحفظ
 * ===========================================
 *
 * يعمل قبل:
 * - user.save()
 * - User.create()
 *
 * لا يعمل مع:
 * - User.findOneAndUpdate()
 * - User.updateOne()
 *
 * 💡 لماذا؟
 * - لأمان كلمات المرور
 * - نستخدم bcrypt مع 12 salt rounds
 */
userSchema.pre('save', async function (next) {
  // تشفير كلمة المرور فقط إذا تم تعديلها
  if (!this.isModified('password')) {
    return next();
  }

  // إذا كان provider ليس local، لا نحتاج password
  if (this.provider !== 'local') {
    return next();
  }

  try {
    // توليد salt
    const salt = await bcrypt.genSalt(12);

    // تشفير كلمة المرور
    this.password = await bcrypt.hash(this.password, salt);

    next();
  } catch (error) {
    next(error);
  }
});

/**
 * 🔍 METHOD: مقارنة كلمة المرور
 * ============================
 *
 * @param {String} enteredPassword - كلمة المرور المُدخلة
 * @returns {Boolean} - true إذا تطابقت
 *
 * 💡 لماذا method منفصلة؟
 * - لإعادة الاستخدام في أماكن مختلفة
 * - للقراءة والصيانة
 *
 * 📝 الاستخدام:
 * const isMatch = await user.comparePassword('password123');
 */
userSchema.methods.comparePassword = async function (enteredPassword) {
  // إذا لم يكن هناك password (OAuth users)
  if (!this.password) {
    return false;
  }

  return await bcrypt.compare(enteredPassword, this.password);
};

/**
 * 🎫 METHOD: إنشاء JWT Token
 * ===========================
 *
 * @returns {String} - JWT Token
 *
 * 💡 ماذا نضع في الـ Token؟
 * - id: معرّف المستخدم
 * - email: البريد الإلكتروني
 * - role: الدور (للـ Authorization)
 *
 * ⚠️ لا تضع:
 * - كلمة المرور
 * - معلومات حساسة جداً
 *
 * 📝 الاستخدام:
 * const token = user.generateJWT();
 */
userSchema.methods.generateJWT = function () {
  return jwt.sign(
    {
      id: this._id,
      email: this.email,
      role: this.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRE || '7d',
    }
  );
};

/**
 * 🔍 STATIC METHOD: إيجاد مستخدم OAuth أو إنشاءه
 * ==============================================
 *
 * @param {Object} profile - بيانات من OAuth provider
 * @returns {Object} - المستخدم
 *
 * 💡 لماذا static method؟
 * - تُستدعى على الـ Model نفسه (User.findOrCreate)
 * - وليس على instance (user.findOrCreate)
 */
userSchema.statics.findOrCreate = async function (profile) {
  const { provider, id, email, displayName, photo } = profile;

  // 1. البحث عن المستخدم
  let user = await this.findOne({
    $or: [{ providerId: id, provider }, { email: email }],
  });

  // 2. إذا وُجد، تحديث آخر تسجيل دخول
  if (user) {
    user.lastLogin = Date.now();

    // تحديث الصورة إذا تغيرت
    if (photo && photo !== user.avatar) {
      user.avatar = photo;
    }

    await user.save();
    return user;
  }

  // 3. إنشاء مستخدم جديد
  user = await this.create({
    email: email,
    name: displayName,
    avatar: photo,
    provider: provider,
    providerId: id,
    isVerified: true, // OAuth users مُفعّلين تلقائياً
  });

  return user;
};

/**
 * 📊 INDEXES
 * ==========
 *
 * لتحسين الأداء في البحث
 */

// Index على email (يُنشأ تلقائياً بسبب unique: true)
// userSchema.index({ email: 1 });

// Compound index على provider و providerId
userSchema.index({ provider: 1, providerId: 1 });

// Index على role (للبحث السريع عن admins)
userSchema.index({ role: 1 });

/**
 * 📊 معلومات عن Indexes:
 * ====================
 *
 * ما هو Index؟
 * - مثل الفهرس في الكتاب
 * - يسرّع البحث في قاعدة البيانات
 *
 * متى نستخدمه؟
 * - الحقول التي نبحث فيها كثيراً
 * - الحقول المستخدمة في WHERE clauses
 *
 * ⚠️ لكن احذر:
 * - كل index يستهلك مساحة
 * - يبطئ الـ write operations قليلاً
 * - لا تضع index على كل شيء!
 *
 * 💡 قاعدة عامة:
 * - ضع index على الحقول التي تبحث فيها
 * - وليس الحقول التي تُحدّثها كثيراً
 */

// إنشاء وتصدير الـ Model
const User = mongoose.model('User', userSchema);

module.exports = User;
