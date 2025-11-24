# 🚀 دليل البدء السريع

## ⚡ Quick Start (5 دقائق)

### 1. التثبيت

```bash
# Clone
git clone https://github.com/yourusername/passportjs-tutorial.git
cd passportjs-tutorial

# Install
npm install

# Setup .env
cp .env.example .env
```

### 2. إعداد `.env` الأساسي

افتح ملف `.env` وعدّل:

```env
MONGODB_URI=mongodb://localhost:27017/passportjs-tutorial
JWT_SECRET=your-random-secret-here
SESSION_SECRET=your-random-session-secret
```

### 3. تشغيل MongoDB

```bash
# إذا مُثبّت محلياً
sudo systemctl start mongod

# أو Docker
docker run -d -p 27017:27017 mongo
```

### 4. تشغيل التطبيق

```bash
npm run dev
```

✅ افتح: `http://localhost:3000`

---

## 📝 إنشاء Secrets عشوائية

### لـ JWT_SECRET و SESSION_SECRET:

```bash
# استخدم Node.js
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# أو OpenSSL
openssl rand -base64 64
```

انسخ الناتج إلى `.env`:

```env
JWT_SECRET=<الناتج الأول>
SESSION_SECRET=<الناتج الثاني>
```

---

## 🧪 الاختبار السريع

### 1. بدون OAuth (سريع):

1. سجّل حساب جديد في `/register.html`
2. سجّل الدخول في `/login.html`
3. افتح Dashboard في `/dashboard.html`

### 2. مع OAuth (يحتاج إعداد):

اتبع التعليمات في [README.md](./README.md#-إعداد-oauth)

---

## 🆘 حل المشاكل الشائعة

### ❌ خطأ: "Cannot connect to MongoDB"

**الحل:**

```bash
# تأكد أن MongoDB يعمل
sudo systemctl status mongod

# أو ابدأه
sudo systemctl start mongod
```

### ❌ خطأ: "Port 3000 already in use"

**الحل:**

```bash
# غيّر PORT في .env
PORT=4000

# أو أوقف العملية الأخرى
lsof -ti:3000 | xargs kill -9
```

### ❌ OAuth لا يعمل

**الحل:**

- تأكد من أن credentials في `.env` صحيحة
- تأكد من أن callback URLs مُطابقة بالضبط
- تحقق من الـ console للأخطاء

---

## 📚 الخطوات التالية

1. ✅ اقرأ [THEORY.md](./docs/THEORY.md) للفهم العميق
2. ✅ استكشف الكود في `src/`
3. ✅ جرّب تعديل الاستراتيجيات
4. ✅ أضف ميزات جديدة

---

## 💡 نصائح

- **للتطوير:** استخدم `npm run dev` (auto-restart)
- **للإنتاج:** استخدم PM2 أو Docker
- **للتعلم:** اقرأ الكومنتات في كل ملف

---

## 🔗 روابط سريعة

- [الصفحة الرئيسية](http://localhost:3000/)
- [تسجيل دخول](http://localhost:3000/login.html)
- [تسجيل جديد](http://localhost:3000/register.html)
- [Dashboard](http://localhost:3000/dashboard.html)
- [Health Check](http://localhost:3000/health)

---

**مستعد؟ 🚀 ابدأ الآن!**

```bash
npm run dev
```
