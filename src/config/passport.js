/**
 * ⚙️ PASSPORT CONFIGURATION
 * ==========================
 *
 * هذا الملف يجمع كل استراتيجيات Passport
 * ويُصدّر دالة واحدة لإعدادهم
 *
 * 💡 لماذا ملف منفصل؟
 * - تنظيم الكود
 * - سهولة الصيانة
 * - إمكانية تشغيل/إيقاف استراتيجيات بسهولة
 */

/**
 * تكوين Passport مع جميع الاستراتيجيات
 *
 * @param {Object} passport - كائن Passport
 */
module.exports = function (passport) {
  console.log('⚙️ Configuring Passport strategies...');

  // 🔐 Local Strategy (Email & Password)
  // ===================================
  // للمصادقة التقليدية
  try {
    require('./strategies/local-strategy')(passport);
    console.log('  ✅ Local Strategy configured');
  } catch (error) {
    console.error('  ❌ Local Strategy failed:', error.message);
  }

  // 🎫 JWT Strategy (Token-based)
  // =============================
  // للـ REST APIs و Stateless authentication
  try {
    require('./strategies/jwt-strategy')(passport);
    console.log('  ✅ JWT Strategy configured');
  } catch (error) {
    console.error('  ❌ JWT Strategy failed:', error.message);
  }

  // 🌐 OAuth Strategies
  // ===================

  // Google OAuth
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    try {
      require('./strategies/google-strategy')(passport);
      console.log('  ✅ Google Strategy configured');
    } catch (error) {
      console.error('  ❌ Google Strategy failed:', error.message);
    }
  } else {
    console.log('  ⚠️ Google Strategy skipped (credentials not found)');
  }

  // Facebook OAuth
  if (process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET) {
    try {
      require('./strategies/facebook-strategy')(passport);
      console.log('  ✅ Facebook Strategy configured');
    } catch (error) {
      console.error('  ❌ Facebook Strategy failed:', error.message);
    }
  } else {
    console.log('  ⚠️ Facebook Strategy skipped (credentials not found)');
  }

  // GitHub OAuth
  if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
    try {
      require('./strategies/github-strategy')(passport);
      console.log('  ✅ GitHub Strategy configured');
    } catch (error) {
      console.error('  ❌ GitHub Strategy failed:', error.message);
    }
  } else {
    console.log('  ⚠️ GitHub Strategy skipped (credentials not found)');
  }

  console.log('✅ Passport configuration complete!\n');
};

/**
 * 📚 ملاحظات:
 * ===========
 *
 * 1️⃣ التحقق من المتغيرات البيئية:
 * --------------------------------
 * - نتحقق من وجود credentials قبل تحميل الاستراتيجية
 * - يسمح بتشغيل التطبيق حتى لو بعض OAuth غير مُعد
 * - مفيد في التطوير (قد لا تحتاج كل الـ OAuth)
 *
 * 2️⃣ Error Handling:
 * ------------------
 * - نلتقط الأخطاء في كل استراتيجية
 * - لا نوقف التطبيق إذا فشلت استراتيجية واحدة
 * - نعرض رسالة واضحة
 *
 * 3️⃣ Logging:
 * -----------
 * - نسجّل أي استراتيجية تم تحميلها
 * - يساعد في debugging
 * - يوضح للمطور ما هو مُفعّل
 *
 * 4️⃣ إضافة استراتيجيات جديدة:
 * ---------------------------
 * فقط أضف:
 * ```javascript
 * if (process.env.TWITTER_API_KEY && process.env.TWITTER_API_SECRET) {
 *   require('./strategies/twitter-strategy')(passport);
 *   console.log('  ✅ Twitter Strategy configured');
 * }
 * ```
 *
 * 5️⃣ الترتيب مهم؟
 * ---------------
 * ❌ لا! الترتيب لا يهم
 * - كل استراتيجية مستقلة
 * - Passport يختار الاستراتيجية بالاسم
 * - passport.authenticate('local') أو 'jwt' أو 'google'
 *
 * 6️⃣ Environment Variables:
 * -------------------------
 * تأكد من وجود .env مع:
 * ```
 * JWT_SECRET=your-jwt-secret
 * GOOGLE_CLIENT_ID=...
 * GOOGLE_CLIENT_SECRET=...
 * FACEBOOK_APP_ID=...
 * FACEBOOK_APP_SECRET=...
 * GITHUB_CLIENT_ID=...
 * GITHUB_CLIENT_SECRET=...
 * ```
 */
