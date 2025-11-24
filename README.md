# 🔐 Passport.js - الدليل العملاق الشامل

<div align="center">

![Passport.js](https://img.shields.io/badge/Passport.js-34E27A?style=for-the-badge&logo=passport&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)

**دليل عملي شامل للمصادقة (Authentication) في Node.js باستخدام Passport.js**

[📖 الشرح النظري](./docs/THEORY.md) • [💻 البدء السريع](#-البدء-السريع) • [📚 التوثيق](#-المحتويات)

</div>

---

## 📋 جدول المحتويات

- [نظرة عامة](#-نظرة-عامة)
- [المميزات](#-المميزات)
- [المتطلبات](#-المتطلبات)
- [التثبيت](#-التثبيت)
- [البدء السريع](#-البدء-السريع)
- [هيكل المشروع](#-هيكل-المشروع)
- [الاستراتيجيات](#-الاستراتيجيات)
- [إعداد OAuth](#-إعداد-oauth)
- [الأمان](#-الأمان)
- [التطوير](#-التطوير)
- [الإنتاج](#-الإنتاج)
- [الموارد](#-الموارد)

---

## 🎯 نظرة عامة

هذا المشروع هو **دليل تعليمي شامل وعملي** لتطبيق المصادقة (Authentication) في تطبيقات Node.js باستخدام مكتبة Passport.js. يغطي المشروع:

### ✨ ما يميز هذا المشروع؟

- 📝 **كومنتات عربية شاملة** - كل سطر مشروح
- 🎓 **شرح نظري مفصّل** - مفاهيم، مميزات، عيوب، tradeoffs
- 💼 **كود احترافي** - جاهز للاستخدام في مشاريع حقيقية
- 🔐 **جميع الاستراتيجيات** - Local, JWT, OAuth (Google, Facebook, GitHub)
- 🛡️ **أفضل ممارسات الأمان** - CSRF, XSS, Rate Limiting
- 🎨 **واجهة مستخدم كاملة** - HTML, CSS, JavaScript

---

## ⭐ المميزات

### 🔐 استراتيجيات المصادقة

| الاستراتيجية       | الوصف                  | Use Case               |
| ------------------ | ---------------------- | ---------------------- |
| **Local Strategy** | Email & Password       | تطبيقات Web تقليدية    |
| **JWT Strategy**   | Token-based            | REST APIs, Mobile Apps |
| **Google OAuth**   | تسجيل دخول بـ Google   | B2C Applications       |
| **Facebook OAuth** | تسجيل دخول بـ Facebook | Social Applications    |
| **GitHub OAuth**   | تسجيل دخول بـ GitHub   | Developer Tools        |

### 🛡️ الأمان

- ✅ تشفير كلمات المرور بـ bcrypt (12 rounds)
- ✅ JWT Tokens مع انتهاء صلاحية
- ✅ Session management مع MongoDB
- ✅ CSRF Protection
- ✅ XSS Prevention
- ✅ Rate Limiting
- ✅ Helmet Security Headers
- ✅ Input Validation

### 🎨 واجهة المستخدم

- 📱 Responsive Design
- 🎯 تجربة مستخدم سلسة
- 🔄 حالات Loading و Error handling
- 📊 Dashboard كامل
- 🧪 API Testing interface

---

## 📦 المتطلبات

قبل البدء، تأكد من تثبيت:

```bash
Node.js >= 14.x
MongoDB >= 4.x
npm أو yarn
```

### التحقق من التثبيت:

```bash
node --version    # يجب أن يكون >= 14
npm --version     # أي إصدار حديث
mongo --version   # يجب أن يكون >= 4
```

---

## 🚀 التثبيت

### 1️⃣ Clone المشروع

```bash
git clone https://github.com/yourusername/passportjs-tutorial.git
cd passportjs-tutorial
```

### 2️⃣ تثبيت Dependencies

```bash
npm install
```

### 3️⃣ إعداد المتغيرات البيئية

انسخ ملف `.env.example` إلى `.env`:

```bash
cp .env.example .env
```

ثم عدّل الملف:

```env
# ⚙️ إعدادات التطبيق
NODE_ENV=development
PORT=3000
APP_URL=http://localhost:3000

# 🗄️ قاعدة البيانات
MONGODB_URI=mongodb://localhost:27017/passportjs-tutorial

# 🔑 JWT
JWT_SECRET=your-super-secret-jwt-key-change-this
JWT_EXPIRE=7d

# 🍪 Session
SESSION_SECRET=your-super-secret-session-key-change-this

# 🌐 OAuth (اختياري - انظر القسم التالي)
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
# ... إلخ
```

### 4️⃣ تشغيل MongoDB

تأكد أن MongoDB يعمل:

```bash
# Linux/Mac
sudo systemctl start mongod

# أو باستخدام Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

### 5️⃣ تشغيل التطبيق

```bash
# Development mode (مع auto-restart)
npm run dev

# Production mode
npm start
```

✅ افتح المتصفح على: `http://localhost:3000`

---

## ⚡ البدء السريع

### تجربة سريعة (بدون OAuth)

1. شغّل التطبيق:

```bash
npm run dev
```

2. افتح `http://localhost:3000`

3. سجّل حساب جديد بـ Email & Password

4. استمتع بتجربة جميع المميزات!

### مع OAuth (يحتاج إعداد)

انظر قسم [إعداد OAuth](#-إعداد-oauth)

---

## 📁 هيكل المشروع

```
passportjs-tutorial/
├── 📄 package.json              # Dependencies & Scripts
├── 📄 .env.example              # نموذج المتغيرات البيئية
├── 📄 .gitignore
├── 📄 README.md                 # هذا الملف
│
├── 📂 src/                      # الكود الرئيسي
│   ├── 📄 server.js            # Entry point
│   │
│   ├── 📂 config/              # إعدادات
│   │   ├── 📄 database.js      # اتصال MongoDB
│   │   ├── 📄 passport.js      # إعداد Passport
│   │   └── 📂 strategies/      # استراتيجيات Passport
│   │       ├── 📄 local-strategy.js
│   │       ├── 📄 jwt-strategy.js
│   │       ├── 📄 google-strategy.js
│   │       ├── 📄 facebook-strategy.js
│   │       └── 📄 github-strategy.js
│   │
│   ├── 📂 models/              # نماذج قاعدة البيانات
│   │   └── 📄 User.js
│   │
│   ├── 📂 controllers/         # منطق العمل
│   │   └── 📄 authController.js
│   │
│   ├── 📂 routes/              # مسارات API
│   │   └── 📄 auth.routes.js
│   │
│   └── 📂 middleware/          # Middleware functions
│       └── 📄 auth.js          # Authentication & Authorization
│
├── 📂 public/                  # واجهة المستخدم
│   ├── 📄 index.html
│   ├── 📄 login.html
│   ├── 📄 register.html
│   ├── 📄 dashboard.html
│   ├── 📂 css/
│   │   └── 📄 style.css
│   └── 📂 js/
│       └── 📄 main.js
│
└── 📂 docs/                    # التوثيق
    └── 📄 THEORY.md            # الشرح النظري الشامل
```

---

## 🔐 الاستراتيجيات

### 1️⃣ Local Strategy (Email & Password)

**المسارات:**

```javascript
POST / auth / register;
POST / auth / login;
POST / auth / logout;
```

**مثال على الاستخدام:**

```javascript
// التسجيل
fetch('/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'أحمد محمد',
    email: 'ahmed@example.com',
    password: 'password123',
  }),
});

// تسجيل الدخول
fetch('/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'ahmed@example.com',
    password: 'password123',
  }),
  credentials: 'include', // مهم للـ sessions
});
```

### 2️⃣ JWT Strategy (Token-based)

**الاستخدام:**

```javascript
// الحصول على Token بعد Login
const response = await fetch('/auth/login', { ... });
const { token } = await response.json();

// استخدام Token في الطلبات
fetch('/auth/profile', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
```

### 3️⃣ OAuth Strategies

**المسارات:**

```javascript
// Google
GET / auth / google;
GET / auth / google / callback;

// Facebook
GET / auth / facebook;
GET / auth / facebook / callback;

// GitHub
GET / auth / github;
GET / auth / github / callback;
```

**الاستخدام:**

```html
<!-- في HTML -->
<button onclick="window.location.href='/auth/google'">
  تسجيل الدخول بـ Google
</button>
```

---

## 🌐 إعداد OAuth

### Google OAuth

1. **اذهب إلى:** [Google Cloud Console](https://console.cloud.google.com/)

2. **أنشئ مشروع جديد:**

   - اضغط "New Project"
   - أدخل اسم المشروع

3. **فعّل Google+ API:**

   - APIs & Services → Library
   - ابحث عن "Google+ API"
   - Enable

4. **أنشئ OAuth credentials:**

   - APIs & Services → Credentials
   - Create Credentials → OAuth client ID
   - Application type: Web application
   - Authorized redirect URIs:
     ```
     http://localhost:3000/auth/google/callback
     ```

5. **انسخ إلى `.env`:**
   ```env
   GOOGLE_CLIENT_ID=your-client-id
   GOOGLE_CLIENT_SECRET=your-client-secret
   ```

### Facebook OAuth

1. **اذهب إلى:** [Facebook Developers](https://developers.facebook.com/)

2. **أنشئ تطبيق:**

   - My Apps → Create App
   - Consumer أو None

3. **أضف Facebook Login:**

   - Products → Facebook Login → Set Up
   - Web → Site URL: `http://localhost:3000`

4. **OAuth Redirect URIs:**

   - Settings → Basic
   - Valid OAuth Redirect URIs:
     ```
     http://localhost:3000/auth/facebook/callback
     ```

5. **انسخ إلى `.env`:**
   ```env
   FACEBOOK_APP_ID=your-app-id
   FACEBOOK_APP_SECRET=your-app-secret
   ```

### GitHub OAuth

1. **اذهب إلى:** [GitHub Settings](https://github.com/settings/developers)

2. **OAuth Apps → New OAuth App:**

   - Application name: "My App"
   - Homepage URL: `http://localhost:3000`
   - Callback URL:
     ```
     http://localhost:3000/auth/github/callback
     ```

3. **انسخ إلى `.env`:**
   ```env
   GITHUB_CLIENT_ID=your-client-id
   GITHUB_CLIENT_SECRET=your-client-secret
   ```

---

## 🛡️ الأمان

### Best Practices المُطبّقة:

1. **كلمات المرور:**

   - تشفير bcrypt مع 12 rounds
   - لا تُخزن plain text أبداً
   - Validation (minimum 6 characters)

2. **JWT Tokens:**

   - Secret key قوي وعشوائي
   - Expiration time محدد
   - Stored in httpOnly cookies (أفضل من localStorage)

3. **Sessions:**

   - Stored في MongoDB (ليس memory)
   - Secure cookies في production
   - SameSite attribute للحماية من CSRF

4. **Headers:**

   - Helmet middleware لـ security headers
   - CORS مُكوّن بشكل صحيح

5. **Rate Limiting:**
   - حد أقصى 100 request / 15 دقيقة
   - يمنع brute force attacks

### إضافات للإنتاج:

```javascript
// في server.js
const compression = require('compression');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');

app.use(compression()); // ضغط الـ responses
app.use(mongoSanitize()); // منع NoSQL injection
app.use(xss()); // منع XSS attacks
```

---

## 💻 التطوير

### Scripts متاحة:

```bash
# تشغيل في وضع التطوير (مع nodemon)
npm run dev

# تشغيل عادي
npm start

# اختبارات (إذا أضفت)
npm test
```

### Debugging:

```bash
# مع debugging enabled
DEBUG=passport* npm run dev
```

### Linting & Formatting:

```bash
# ESLint
npm run lint

# Prettier
npm run format
```

---

## 🚀 الإنتاج

### Checklist قبل النشر:

- [ ] `NODE_ENV=production`
- [ ] استخدم secrets قوية وعشوائية
- [ ] استخدم HTTPS
- [ ] شغّل MongoDB على سيرفر منفصل
- [ ] استخدم process manager (PM2)
- [ ] استخدم reverse proxy (nginx)
- [ ] فعّل logging (Winston)
- [ ] راقب الأداء (New Relic, DataDog)
- [ ] احفظ backup للقاعدة
- [ ] حدّث OAuth callback URLs

### Deployment مع PM2:

```bash
# تثبيت PM2
npm install -g pm2

# تشغيل التطبيق
pm2 start src/server.js --name passportjs-app

# إعادة التشغيل عند تحديث
pm2 restart passportjs-app

# عرض logs
pm2 logs passportjs-app

# Status
pm2 status
```

### Environment Variables في Production:

استخدم secrets management:

- AWS Secrets Manager
- HashiCorp Vault
- Kubernetes Secrets
- Docker Secrets

---

## 📚 الموارد

### التوثيق الرسمي:

- [Passport.js](http://www.passportjs.org/)
- [Express.js](https://expressjs.com/)
- [MongoDB](https://docs.mongodb.com/)
- [JSON Web Tokens](https://jwt.io/)

### مقالات مفيدة:

- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [Express Security Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)
- [Session vs Token Authentication](https://security.stackexchange.com/questions/81756/session-authentication-vs-token-authentication)

### فيديوهات:

- [Passport.js Tutorial - YouTube](https://www.youtube.com/results?search_query=passport.js+tutorial)

---

## 🤝 المساهمة

مساهماتك مُرحّب بها!

1. Fork المشروع
2. أنشئ branch جديد (`git checkout -b feature/amazing`)
3. Commit التغييرات (`git commit -m 'Add amazing feature'`)
4. Push إلى branch (`git push origin feature/amazing`)
5. افتح Pull Request

---

## 📝 License

هذا المشروع مفتوح المصدر تحت رخصة MIT.

---

## 💡 نصائح أخيرة

1. **اقرأ الكومنتات** - كل ملف مشروح بالتفصيل
2. **جرّب الكود** - لا تخف من التعديل والتجربة
3. **راجع [THEORY.md](./docs/THEORY.md)** - لفهم المفاهيم بعمق
4. **اسأل** - إذا احتجت مساعدة، افتح Issue

---

<div align="center">

**صُنع بـ ❤️ لتعليم المطورين العرب**

⭐ إذا أعجبك المشروع، لا تنسَ Star!

[⬆ العودة للأعلى](#-passportjs---الدليل-العملاق-الشامل)

</div>
