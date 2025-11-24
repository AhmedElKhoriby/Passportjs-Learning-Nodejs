/**
 * 🔐 LOCAL STRATEGY (Username & Password)
 * ========================================
 *
 * هذه الاستراتيجية للمصادقة باستخدام:
 * - البريد الإلكتروني (Email)
 * - كلمة المرور (Password)
 *
 * 📝 كيف تعمل؟
 * 1. المستخدم يُدخل email و password
 * 2. Passport يستدعي verify callback
 * 3. نبحث عن المستخدم في قاعدة البيانات
 * 4. نقارن كلمة المرور
 * 5. نُرجع النتيجة لـ Passport
 *
 * 💡 متى نستخدمها؟
 * - تسجيل دخول تقليدي
 * - تطبيقات Web
 * - عندما نريد تحكم كامل في البيانات
 */

const LocalStrategy = require('passport-local').Strategy;
const User = require('../models/User');

/**
 * تكوين Local Strategy
 *
 * @param {Object} passport - كائن Passport
 */
module.exports = function (passport) {
  passport.use(
    'local', // اسم الاستراتيجية
    new LocalStrategy(
      {
        // 📝 Options: تحديد أسماء الحقول
        usernameField: 'email', // نستخدم email بدلاً من username
        passwordField: 'password', // اسم حقل كلمة المرور
        passReqToCallback: false, // هل نريد req كـ parameter أول؟
      },

      /**
       * 🔍 Verify Callback
       * ==================
       *
       * هذه الدالة يستدعيها Passport للتحقق من بيانات المستخدم
       *
       * @param {String} email - البريد الإلكتروني المُدخل
       * @param {String} password - كلمة المرور المُدخلة
       * @param {Function} done - Callback للإرجاع
       *
       * 📝 القيم المُرجَعة بـ done:
       * - done(error) - عند حدوث خطأ في السيرفر
       * - done(null, false) - بيانات خاطئة (authentication فشل)
       * - done(null, false, { message }) - فشل مع رسالة
       * - done(null, user) - نجح (authentication نجح)
       */
      async (email, password, done) => {
        try {
          // 1️⃣ البحث عن المستخدم بالبريد الإلكتروني
          // نضيف .select('+password') لأننا أخفيناه في الـ Schema
          const user = await User.findOne({ email }).select('+password');

          // 2️⃣ التحقق: هل المستخدم موجود؟
          if (!user) {
            return done(null, false, {
              message: 'البريد الإلكتروني غير مسجل',
            });
          }

          // 3️⃣ التحقق: هل المستخدم سجّل بـ local؟
          // (ربما سجّل بـ Google وحاول تسجيل الدخول بـ password!)
          if (user.provider !== 'local') {
            return done(null, false, {
              message: `هذا الحساب مسجل عبر ${user.provider}. يرجى استخدام نفس الطريقة لتسجيل الدخول.`,
            });
          }

          // 4️⃣ التحقق: هل لديه password؟
          // (للأمان، في حالة بيانات غير متسقة)
          if (!user.password) {
            return done(null, false, {
              message: 'خطأ في بيانات الحساب. يرجى الاتصال بالدعم.',
            });
          }

          // 5️⃣ مقارنة كلمة المرور
          const isPasswordMatch = await user.comparePassword(password);

          if (!isPasswordMatch) {
            return done(null, false, {
              message: 'كلمة المرور غير صحيحة',
            });
          }

          // 6️⃣ تحديث آخر تسجيل دخول
          user.lastLogin = Date.now();
          await user.save();

          // ✅ نجح التحقق!
          return done(null, user);
        } catch (error) {
          // ❌ خطأ في السيرفر (مثل: قاعدة البيانات معطلة)
          console.error('❌ Local Strategy Error:', error);
          return done(error);
        }
      }
    )
  );

  /**
   * 🍪 SERIALIZE USER
   * ==================
   *
   * يُستدعى عند تسجيل الدخول الناجح
   * نخزن ID المستخدم فقط في الـ session
   *
   * 💡 لماذا ID فقط؟
   * - لتوفير المساحة
   * - Sessions تُخزن في قاعدة البيانات أو الذاكرة
   * - تخزين كل بيانات المستخدم مُكلف
   *
   * 📝 Session structure:
   * {
   *   passport: {
   *     user: '507f1f77bcf86cd799439011'  // فقط الـ ID
   *   }
   * }
   */
  passport.serializeUser((user, done) => {
    // نخزن الـ ID فقط
    done(null, user.id);
  });

  /**
   * 🔄 DESERIALIZE USER
   * ===================
   *
   * يُستدعى في كل request بعد تسجيل الدخول
   * نسترجع بيانات المستخدم الكاملة من قاعدة البيانات
   *
   * 💡 لماذا في كل request؟
   * - لأن req.user يجب أن يكون متاحاً
   * - لضمان أحدث البيانات
   *
   * ⚠️ تحسين الأداء:
   * - يمكن استخدام Redis للـ caching
   * - أو تخزين مؤقت في الـ memory
   * - لكن احذر من البيانات القديمة!
   *
   * @param {String} id - الـ ID من الـ session
   * @param {Function} done - Callback للإرجاع
   */
  passport.deserializeUser(async (id, done) => {
    try {
      // استرجاع المستخدم من قاعدة البيانات
      const user = await User.findById(id);

      // التحقق: هل المستخدم موجود؟
      // (ربما تم حذف الحساب بعد تسجيل الدخول!)
      if (!user) {
        return done(null, false);
      }

      // ✅ إرجاع المستخدم
      done(null, user);
    } catch (error) {
      // ❌ خطأ في قاعدة البيانات
      console.error('❌ Deserialize Error:', error);
      done(error, null);
    }
  });
};

/**
 * 📚 ملاحظات إضافية:
 * ==================
 *
 * 1️⃣ Security Best Practices:
 * ---------------------------
 * ✅ نستخدم bcrypt مع 12 rounds
 * ✅ نخفي password من الـ Schema
 * ✅ نتحقق من provider قبل المقارنة
 * ✅ نحدّث lastLogin (للتتبع والأمان)
 *
 * 2️⃣ Error Messages:
 * ------------------
 * ⚠️ لا تكشف معلومات كثيرة:
 * ❌ "هذا البريد غير موجود" → يساعد المهاجمين
 * ✅ "البريد أو كلمة المرور غير صحيحة" → أفضل
 *
 * لكن في هذا Tutorial، نوضح الرسائل للتعليم
 *
 * 3️⃣ Rate Limiting:
 * -----------------
 * 💡 يُفضّل إضافة:
 * - حد لعدد المحاولات
 * - تأخير بين المحاولات
 * - قفل الحساب بعد محاولات كثيرة
 * (سنطبق هذا في middleware لاحقاً)
 *
 * 4️⃣ Session vs JWT:
 * -------------------
 * هذه الاستراتيجية تستخدم Sessions
 * إذا أردت JWT، استخدم jwt-strategy.js
 */
