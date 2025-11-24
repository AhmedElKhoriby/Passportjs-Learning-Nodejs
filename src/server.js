/**
 * 🚀 EXPRESS SERVER - MAIN ENTRY POINT
 * =====================================
 *
 * الملف الرئيسي للتطبيق
 *
 * 📦 المكونات:
 * - Express App Setup
 * - Middleware Configuration
 * - Passport Configuration
 * - Database Connection
 * - Routes Setup
 * - Error Handling
 * - Server Start
 */

// ═══════════════════════════════════════════════════════════════
// 📦 IMPORTS
// ═══════════════════════════════════════════════════════════════

require('dotenv').config(); // تحميل المتغيرات البيئية من .env

const express = require('express');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const passport = require('passport');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const path = require('path');

// ═══════════════════════════════════════════════════════════════
// 🔧 CONFIGURATION
// ═══════════════════════════════════════════════════════════════

const connectDB = require('./config/database');
const configurePassport = require('./config/passport');

// Routes
const authRoutes = require('./routes/auth.routes');

// ═══════════════════════════════════════════════════════════════
// 🚀 APP INITIALIZATION
// ═══════════════════════════════════════════════════════════════

const app = express();
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

console.log('🚀 Starting Passport.js Tutorial Server...');
console.log(`📍 Environment: ${NODE_ENV}`);
console.log(`🔌 Port: ${PORT}\n`);

// ═══════════════════════════════════════════════════════════════
// 🔌 DATABASE CONNECTION
// ═══════════════════════════════════════════════════════════════

connectDB();

// ═══════════════════════════════════════════════════════════════
// 🛡️ SECURITY MIDDLEWARE
// ═══════════════════════════════════════════════════════════════

/**
 * 🪖 Helmet - حماية Headers
 * =========================
 * يضيف security headers تلقائياً:
 * - X-Content-Type-Options
 * - X-Frame-Options
 * - X-XSS-Protection
 * - Strict-Transport-Security
 * - Content-Security-Policy
 */
app.use(
  helmet({
    contentSecurityPolicy: false, // نعطله للـ OAuth redirects
  })
);

/**
 * 🚦 Rate Limiting
 * ================
 * يحد من عدد الطلبات لمنع:
 * - Brute force attacks
 * - DDoS attacks
 * - API abuse
 */
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 دقيقة
  max: 100, // 100 طلب كحد أقصى
  message: {
    success: false,
    message: 'طلبات كثيرة. يرجى المحاولة لاحقاً',
    error: 'Too many requests',
  },
  standardHeaders: true, // إرجاع rate limit info في headers
  legacyHeaders: false,
});

app.use('/api/', limiter); // فقط على مسارات API

/**
 * 🌐 CORS - Cross-Origin Resource Sharing
 * ========================================
 * يسمح بالطلبات من domains أخرى
 */
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true, // يسمح بإرسال cookies
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// ═══════════════════════════════════════════════════════════════
// 📝 LOGGING MIDDLEWARE
// ═══════════════════════════════════════════════════════════════

/**
 * Morgan - HTTP request logger
 * ===========================
 * يسجل جميع الطلبات:
 * - Method, URL, Status, Response time
 */
if (NODE_ENV === 'development') {
  app.use(morgan('dev')); // تنسيق ملون للتطوير
} else {
  app.use(morgan('combined')); // تنسيق مفصل للإنتاج
}

// ═══════════════════════════════════════════════════════════════
// 🔧 GENERAL MIDDLEWARE
// ═══════════════════════════════════════════════════════════════

/**
 * Body Parsers
 * ============
 * لقراءة البيانات من الطلبات
 */
app.use(express.json()); // JSON bodies
app.use(express.urlencoded({ extended: true })); // URL-encoded bodies
app.use(cookieParser()); // Parse cookies

/**
 * Static Files
 * ============
 * لخدمة الملفات الثابتة (HTML, CSS, JS, Images)
 */
app.use(express.static(path.join(__dirname, '../public')));

// ═══════════════════════════════════════════════════════════════
// 🍪 SESSION CONFIGURATION
// ═══════════════════════════════════════════════════════════════

/**
 * Session Setup
 * =============
 *
 * 💡 لماذا نحتاج sessions؟
 * - للحفاظ على حالة المستخدم بين الطلبات
 * - Passport يستخدمها لحفظ user ID
 *
 * 📦 MongoStore:
 * - يخزن sessions في MongoDB
 * - أفضل من MemoryStore (لا تضيع عند إعادة التشغيل)
 * - يعمل مع Load Balancing
 */
app.use(
  session({
    /**
     * 🔐 Secret
     * =========
     * لتشفير الـ session ID
     * يجب أن يكون:
     * - طويل وعشوائي
     * - محفوظ في .env
     * - مختلف في كل environment
     */
    secret:
      process.env.SESSION_SECRET || 'your-secret-key-change-in-production',

    /**
     * 💾 Store
     * ========
     * أين نخزن الـ sessions؟
     */
    store: MongoStore.create({
      mongoUrl: process.env.MONGODB_URI,
      touchAfter: 24 * 3600, // lazy session update (مرة كل 24 ساعة)
    }),

    /**
     * 🔄 Resave
     * =========
     * هل نحفظ session حتى لو لم تتغير؟
     * false = أفضل (أقل عبء على قاعدة البيانات)
     */
    resave: false,

    /**
     * 📝 SaveUninitialized
     * ====================
     * هل نحفظ sessions فارغة؟
     * false = لا نخزن إلا عند الحاجة
     */
    saveUninitialized: false,

    /**
     * 🍪 Cookie Settings
     * ==================
     */
    cookie: {
      httpOnly: true, // لا يمكن الوصول للـ cookie من JavaScript (حماية من XSS)
      secure: NODE_ENV === 'production', // HTTPS only في الإنتاج
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 أيام
      sameSite: 'lax', // حماية من CSRF
    },

    /**
     * 🏷️ Name
     * =======
     * اسم الـ cookie (اختياري)
     */
    name: 'sessionId', // بدلاً من 'connect.sid' الافتراضي
  })
);

// ═══════════════════════════════════════════════════════════════
// 🔐 PASSPORT CONFIGURATION
// ═══════════════════════════════════════════════════════════════

/**
 * تهيئة Passport
 * ==============
 *
 * 1. passport.initialize() - يُحضّر Passport
 * 2. passport.session() - يدعم persistent login sessions
 *
 * ⚠️ الترتيب مهم:
 * - بعد session middleware
 * - قبل routes
 */
app.use(passport.initialize());
app.use(passport.session());

// تحميل جميع الاستراتيجيات
configurePassport(passport);

// ═══════════════════════════════════════════════════════════════
// 🛣️ ROUTES
// ═══════════════════════════════════════════════════════════════

/**
 * Health Check
 * ============
 * للتحقق من أن السيرفر يعمل
 */
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

/**
 * Home Page
 * =========
 */
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

/**
 * Authentication Routes
 * =====================
 */
app.use('/auth', authRoutes);

/**
 * API Routes (مثال)
 * ==================
 */
app.get(
  '/api/protected',
  passport.authenticate('jwt', { session: false }),
  (req, res) => {
    res.json({
      success: true,
      message: 'هذا مسار محمي',
      user: req.user,
    });
  }
);

// ═══════════════════════════════════════════════════════════════
// ❌ ERROR HANDLING
// ═══════════════════════════════════════════════════════════════

/**
 * 404 Handler
 * ===========
 * لجميع المسارات غير الموجودة
 */
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'المسار غير موجود',
    error: 'Not Found',
    path: req.path,
  });
});

/**
 * Global Error Handler
 * ====================
 * لجميع الأخطاء في التطبيق
 */
app.use((err, req, res, next) => {
  console.error('❌ Error:', err);

  // أخطاء Mongoose Validation
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'خطأ في البيانات المُدخلة',
      errors: Object.values(err.errors).map((e) => e.message),
    });
  }

  // أخطاء Mongoose Cast (مثل: ObjectId غير صالح)
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'معرّف غير صالح',
    });
  }

  // أخطاء MongoDB Duplicate Key
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    return res.status(400).json({
      success: false,
      message: `${field} مُستخدم مسبقاً`,
    });
  }

  // خطأ عام
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'خطأ في السيرفر',
    ...(NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// ═══════════════════════════════════════════════════════════════
// 🚀 SERVER START
// ═══════════════════════════════════════════════════════════════

app.listen(PORT, () => {
  console.log(`\n✅ Server is running!`);
  console.log(`📍 Local: http://localhost:${PORT}`);
  console.log(`📍 Health: http://localhost:${PORT}/health`);
  console.log(`📍 API: http://localhost:${PORT}/auth`);
  console.log(`\n🔐 Available OAuth Providers:`);

  if (process.env.GOOGLE_CLIENT_ID) {
    console.log('  ✅ Google OAuth');
  } else {
    console.log('  ⚠️ Google OAuth (not configured)');
  }

  if (process.env.FACEBOOK_APP_ID) {
    console.log('  ✅ Facebook OAuth');
  } else {
    console.log('  ⚠️ Facebook OAuth (not configured)');
  }

  if (process.env.GITHUB_CLIENT_ID) {
    console.log('  ✅ GitHub OAuth');
  } else {
    console.log('  ⚠️ GitHub OAuth (not configured)');
  }

  console.log('\n💡 Tips:');
  console.log('  - Press Ctrl+C to stop');
  console.log('  - Check /health for status');
  console.log('  - Check docs/THEORY.md for documentation\n');
});

// ═══════════════════════════════════════════════════════════════
// 🛑 GRACEFUL SHUTDOWN
// ═══════════════════════════════════════════════════════════════

/**
 * التعامل مع إيقاف التطبيق بشكل صحيح
 * ===================================
 *
 * عند Ctrl+C أو SIGTERM:
 * 1. إغلاق اتصالات قاعدة البيانات
 * 2. إنهاء الطلبات الحالية
 * 3. الخروج من التطبيق
 */
process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

function gracefulShutdown() {
  console.log('\n🛑 Shutting down gracefully...');

  // سيتم إغلاق MongoDB connection في database.js (SIGINT handler)

  process.exit(0);
}

/**
 * التعامل مع الأخطاء غير المُعالَجة
 * ==================================
 */
process.on('unhandledRejection', (err) => {
  console.error('❌ Unhandled Rejection:', err);
  gracefulShutdown();
});

process.on('uncaughtException', (err) => {
  console.error('❌ Uncaught Exception:', err);
  gracefulShutdown();
});

/**
 * 📚 ملاحظات إضافية:
 * ===================
 *
 * 1️⃣ Production Checklist:
 * ------------------------
 * ✅ استخدم HTTPS
 * ✅ اضبط NODE_ENV=production
 * ✅ استخدم process manager (PM2)
 * ✅ فعّل compression middleware
 * ✅ استخدم logger محترف (Winston)
 * ✅ راقب الأداء (New Relic, DataDog)
 * ✅ اضبط rate limiting بشكل صارم
 * ✅ استخدم CDN للـ static files
 * ✅ فعّل caching (Redis)
 * ✅ اختبر الأمان (OWASP)
 *
 * 2️⃣ Environment Variables:
 * -------------------------
 * تأكد من وجود:
 * - NODE_ENV
 * - PORT
 * - MONGODB_URI
 * - SESSION_SECRET
 * - JWT_SECRET
 * - OAuth credentials
 *
 * 3️⃣ Monitoring:
 * --------------
 * أضف:
 * - Health checks
 * - Metrics (requests/sec, response time)
 * - Error tracking (Sentry)
 * - Logging (Winston + ELK Stack)
 *
 * 4️⃣ Performance:
 * ---------------
 * - استخدم clustering للاستفادة من multi-core
 * - أضف caching layer (Redis)
 * - استخدم database indexing
 * - أضف compression middleware
 * - استخدم CDN
 *
 * 5️⃣ Security:
 * ------------
 * - تحديث dependencies بانتظام
 * - استخدم security headers (Helmet)
 * - فعّل HTTPS
 * - استخدم secrets management (Vault)
 * - أضف API key authentication للـ APIs
 * - استخدم WAF (Web Application Firewall)
 */

module.exports = app; // للاختبارات
