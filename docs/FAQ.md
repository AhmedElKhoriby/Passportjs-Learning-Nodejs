# 🎓 أسئلة شائعة (FAQ)

## 📝 عن المشروع

### ❓ ما هو هذا المشروع؟

دليل تعليمي شامل لتطبيق المصادقة (Authentication) في Node.js باستخدام Passport.js. يغطي جميع الاستراتيجيات الشائعة مع شرح مفصّل بالعربية.

### ❓ هل يمكن استخدامه في مشاريع حقيقية؟

نعم! الكود احترافي ويتبع أفضل الممارسات. لكن تأكد من:

- تغيير الـ secrets
- إضافة tests
- مراجعة security checklist

### ❓ هل يدعم TypeScript؟

حالياً لا، لكن يمكن تحويله بسهولة. سأضيف نسخة TypeScript قريباً.

---

## 🔐 عن المصادقة

### ❓ ما الفرق بين Session و JWT؟

| الميزة          | Session     | JWT         |
| --------------- | ----------- | ----------- |
| **التخزين**     | Server-side | Client-side |
| **Stateless**   | ❌          | ✅          |
| **Revocation**  | ✅ سهل      | ❌ صعب      |
| **Scalability** | محدود       | ⭐⭐⭐⭐⭐  |
| **Mobile Apps** | ❌          | ✅          |

**متى تستخدم أيهما؟**

- Session: تطبيقات Web تقليدية
- JWT: REST APIs, Mobile Apps, SPAs

### ❓ كيف أختار استراتيجية المصادقة؟

```
هل تطبيقك API فقط؟
├─ نعم → JWT Strategy
└─ لا → Local Strategy (Session-based)

هل تريد OAuth (Google, Facebook, etc.)؟
├─ نعم → أضف OAuth Strategy
└─ لا → Local Strategy كافية

هل تحتاج Mobile support؟
├─ نعم → JWT Strategy
└─ لا → Session أو JWT (كلاهما يعمل)
```

### ❓ هل يمكن استخدام عدة استراتيجيات معاً؟

نعم! وهذا المشروع يدعم ذلك:

- Local + JWT + OAuth معاً
- المستخدم يختار طريقته المفضلة

---

## 🛡️ عن الأمان

### ❓ هل كلمات المرور آمنة؟

نعم، نستخدم:

- bcrypt للتشفير
- 12 salt rounds (توازن بين الأمان والأداء)
- لا نُخزن plain text أبداً

### ❓ كيف أحمي من Brute Force attacks؟

المشروع يستخدم:

- Rate Limiting (100 request / 15 min)
- يمكن إضافة Account Lockout (انظر ADVANCED.md)

### ❓ هل JWT tokens آمنة؟

JWT آمنة إذا:

- استخدمت secret قوي
- أضفت expiration time
- خزّنتها بشكل صحيح (httpOnly cookies)
- استخدمت HTTPS في production

⚠️ لكن احذر:

- JWT لا يمكن إلغاؤها مباشرة
- استخدم blacklist أو short expiration

---

## 🌐 عن OAuth

### ❓ لماذا OAuth معقّد؟

OAuth مُصمم ليكون آمن جداً:

- يمنع تسريب كلمات المرور
- يعطي المستخدم تحكم في الصلاحيات
- معيار صناعي موثوق

### ❓ هل يجب علي دعم OAuth؟

يعتمد على تطبيقك:

✅ استخدم OAuth إذا:

- B2C application
- تريد تسجيل سريع
- لا تريد إدارة كلمات مرور

❌ لا تستخدم OAuth إذا:

- B2B application (قد يُفضلون SAML/LDAP)
- تطبيق داخلي فقط
- حاجة لتحكم كامل

### ❓ أي OAuth provider أختار؟

**للجمهور العام:**

- Google (الأكثر انتشاراً)
- Facebook (شائع في المنطقة)
- Apple (للـ iOS users)

**للمطورين:**

- GitHub (مثالي)
- GitLab
- Bitbucket

**للمحترفين:**

- LinkedIn
- Microsoft (Azure AD)

---

## 🚀 عن التطوير

### ❓ كيف أضيف استراتيجية جديدة؟

1. ثبّت package:

```bash
npm install passport-twitter
```

2. أنشئ strategy file:

```javascript
// src/config/strategies/twitter-strategy.js
const TwitterStrategy = require('passport-twitter').Strategy;
// ... تطبيق مشابه للاستراتيجيات الأخرى
```

3. أضفها في `passport.js`:

```javascript
require('./strategies/twitter-strategy')(passport);
```

4. أضف routes:

```javascript
router.get('/auth/twitter', passport.authenticate('twitter'));
router.get('/auth/twitter/callback', ...);
```

### ❓ كيف أضيف حقول إضافية للـ User?

في `src/models/User.js`:

```javascript
// أضف الحقول
phone: {
  type: String,
  default: null
},
address: {
  street: String,
  city: String,
  country: String
}
```

لا تنسَ:

- Update validation
- Update forms
- Update controllers

### ❓ كيف أضيف email verification?

انظر `docs/ADVANCED.md` - قسم Email Verification

الخطوات:

1. أضف حقول `verificationToken` و `isVerified`
2. أرسل email عند التسجيل
3. أنشئ route للـ verification
4. امنع الوصول إذا غير مُفعّل

---

## 🐛 حل المشاكل

### ❓ خطأ: "Cannot connect to MongoDB"

**الأسباب:**

- MongoDB غير مُشغّل
- MONGODB_URI خاطئ
- Firewall يمنع الاتصال

**الحل:**

```bash
# تأكد أن MongoDB يعمل
sudo systemctl status mongod

# أو ابدأه
sudo systemctl start mongod

# تحقق من الاتصال
mongo --eval "db.stats()"
```

### ❓ خطأ: "session secret missing"

**السبب:** لم تُعرّف SESSION_SECRET في `.env`

**الحل:**

```bash
# أنشئ secret عشوائي
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# أضفه في .env
SESSION_SECRET=<الناتج>
```

### ❓ OAuth لا يعمل

**الأسباب الشائعة:**

1. Credentials خاطئة
2. Callback URL غير مُطابق
3. App في Development Mode (Facebook)
4. Missing scopes

**الحل:**

```bash
# تحقق من .env
cat .env | grep GOOGLE

# تحقق من callback URL (يجب أن يطابق تماماً)
# ❌ http://localhost:3000/auth/google/callback/
# ✅ http://localhost:3000/auth/google/callback

# تحقق من console للأخطاء
```

### ❓ JWT token منتهي باستمرار

**السبب:** JWT_EXPIRE قصير جداً

**الحل:**

```env
# في .env
JWT_EXPIRE=7d    # 7 أيام
# أو
JWT_EXPIRE=24h   # 24 ساعة
```

---

## 📦 عن Deployment

### ❓ كيف أنشر التطبيق؟

**الخيارات:**

1. **VPS (DigitalOcean, AWS EC2, etc.):**

```bash
# على السيرفر
git clone <repo>
npm install
pm2 start src/server.js
```

2. **Heroku:**

```bash
heroku create
git push heroku main
```

3. **Docker:**

```bash
docker-compose up -d
```

### ❓ ماذا أغيّر في production؟

**Checklist:**

- [ ] `NODE_ENV=production`
- [ ] استخدم secrets قوية
- [ ] فعّل HTTPS
- [ ] استخدم database منفصل
- [ ] فعّل logging
- [ ] أضف monitoring
- [ ] حدّث callback URLs
- [ ] استخدم CDN للـ static files

---

## 💡 نصائح عامة

### ❓ كيف أتعلم أكثر؟

1. **اقرأ الكود:**

   - كل ملف مشروح بالتفصيل
   - الكومنتات تشرح "لماذا" وليس فقط "ماذا"

2. **جرّب التعديل:**

   - أضف حقول جديدة
   - غيّر validation rules
   - أضف middleware مخصص

3. **اقرأ التوثيق:**

   - [docs/THEORY.md](./THEORY.md) - المفاهيم
   - [docs/ADVANCED.md](./ADVANCED.md) - تحسينات
   - Passport.js docs

4. **ابنِ مشروع:**
   - استخدم هذا الكود كـ boilerplate
   - أضف ميزات خاصة بك
   - شارك ما تعلمته

### ❓ كيف أساهم في المشروع؟

مساهماتك مُرحّب بها! 🎉

1. Fork المشروع
2. أنشئ branch جديد
3. اعمل التغييرات
4. افتح Pull Request

**أفكار للمساهمة:**

- ترجمة لغات أخرى
- إضافة OAuth providers جديدة
- تحسينات UI
- إضافة tests
- تحسين documentation

---

## 📞 الدعم

### ❓ أين أطلب المساعدة؟

1. **GitHub Issues:** للأخطاء والطلبات
2. **Discussions:** للأسئلة العامة
3. **Stack Overflow:** باستخدام tags: `passport.js` `node.js`

### ❓ كيف أبلغ عن خطأ؟

افتح Issue في GitHub مع:

- وصف الخطأ
- الخطوات لإعادة إنتاجه
- Environment (Node version, OS, etc.)
- Error logs

---

**هل لديك سؤال آخر؟** افتح Issue! 💬
