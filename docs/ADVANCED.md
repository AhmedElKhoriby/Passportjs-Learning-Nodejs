# 🔐 إضافة الحقول المطلوبة للـ User Model

إذا كنت تريد دعم جميع OAuth providers في نفس الـ User model، أضف هذه الحقول:

```javascript
// في src/models/User.js

// OAuth IDs
googleId: {
  type: String,
  default: null
},

facebookId: {
  type: String,
  default: null
},

githubId: {
  type: String,
  default: null
},

// معلومات إضافية من OAuth
githubUsername: {
  type: String,
  default: null
}
```

---

# 🚀 أوامر npm مفيدة إضافية

أضف هذه الـ scripts في `package.json`:

```json
{
  "scripts": {
    "start": "node src/server.js",
    "dev": "nodemon src/server.js",
    "test": "echo \"Error: no test specified\" && exit 1",
    "seed": "node scripts/seed.js",
    "clean": "rm -rf node_modules package-lock.json && npm install",
    "lint": "eslint src/**/*.js",
    "format": "prettier --write \"src/**/*.js\""
  }
}
```

---

# 📦 Dependencies إضافية مفيدة

```bash
# التثبيت
npm install --save compression express-mongo-sanitize xss-clean hpp

# Dev dependencies
npm install --save-dev eslint prettier nodemon
```

## الاستخدام في server.js:

```javascript
const compression = require('compression');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const hpp = require('hpp');

// بعد middleware الآخر:
app.use(compression()); // ضغط responses
app.use(mongoSanitize()); // منع NoSQL injection
app.use(xss()); // منع XSS
app.use(hpp()); // منع HTTP Parameter Pollution
```

---

# 🔒 تحسينات الأمان الإضافية

## 1. Rate Limiting متقدم:

```javascript
// مثال: rate limiting مختلف لكل endpoint
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'محاولات كثيرة لتسجيل الدخول'
});

app.post('/auth/login', authLimiter, ...);
app.post('/auth/register', authLimiter, ...);
```

## 2. Account Lockout:

```javascript
// في User model:
loginAttempts: {
  type: Number,
  default: 0
},
lockUntil: {
  type: Date,
  default: null
}

// في local-strategy:
if (user.lockUntil && user.lockUntil > Date.now()) {
  return done(null, false, {
    message: 'الحساب مقفل. حاول لاحقاً'
  });
}

// بعد فشل تسجيل الدخول:
user.loginAttempts += 1;
if (user.loginAttempts >= 5) {
  user.lockUntil = Date.now() + 30 * 60 * 1000; // 30 دقيقة
}
await user.save();
```

## 3. Email Verification:

```javascript
// في User model:
isVerified: {
  type: Boolean,
  default: false
},
verificationToken: String,
verificationExpire: Date

// عند التسجيل:
const verificationToken = crypto.randomBytes(32).toString('hex');
user.verificationToken = verificationToken;
user.verificationExpire = Date.now() + 24 * 60 * 60 * 1000; // 24 ساعة

// إرسال email (استخدم nodemailer)
sendVerificationEmail(user.email, verificationToken);
```

---

# 🎨 تحسينات UI/UX

## 1. Loading States:

```css
/* في style.css */
.btn.loading {
  position: relative;
  pointer-events: none;
}

.btn.loading::after {
  content: '';
  position: absolute;
  width: 16px;
  height: 16px;
  top: 50%;
  left: 50%;
  margin-left: -8px;
  margin-top: -8px;
  border: 2px solid #fff;
  border-radius: 50%;
  border-top-color: transparent;
  animation: spinner 0.6s linear infinite;
}

@keyframes spinner {
  to {
    transform: rotate(360deg);
  }
}
```

## 2. Form Validation في الوقت الفعلي:

```javascript
// في auth.js
function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

document.getElementById('email').addEventListener('input', (e) => {
  const email = e.target.value;
  const isValid = validateEmail(email);

  if (isValid) {
    e.target.classList.remove('error');
    e.target.classList.add('valid');
  } else {
    e.target.classList.remove('valid');
    e.target.classList.add('error');
  }
});
```

---

# 📊 Logging في Production

## استخدام Winston:

```bash
npm install winston
```

```javascript
// src/utils/logger.js
const winston = require('winston');

const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
  ],
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(
    new winston.transports.Console({
      format: winston.format.simple(),
    })
  );
}

module.exports = logger;
```

## الاستخدام:

```javascript
const logger = require('./utils/logger');

logger.info('User logged in', { userId: user._id, email: user.email });
logger.error('Login failed', { email, error: err.message });
```

---

# 🐳 Docker Support

## Dockerfile:

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

EXPOSE 3000

CMD ["node", "src/server.js"]
```

## docker-compose.yml:

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - '3000:3000'
    environment:
      - NODE_ENV=production
      - MONGODB_URI=mongodb://mongo:27017/passportjs
    depends_on:
      - mongo
    restart: unless-stopped

  mongo:
    image: mongo:latest
    ports:
      - '27017:27017'
    volumes:
      - mongo-data:/data/db
    restart: unless-stopped

volumes:
  mongo-data:
```

## الاستخدام:

```bash
# Build & Run
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down
```

---

# 🧪 Testing

## Jest Setup:

```bash
npm install --save-dev jest supertest
```

```javascript
// tests/auth.test.js
const request = require('supertest');
const app = require('../src/server');

describe('Authentication', () => {
  test('POST /auth/register - success', async () => {
    const res = await request(app).post('/auth/register').send({
      name: 'Test User',
      email: 'test@example.com',
      password: 'password123',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.user).toHaveProperty('email', 'test@example.com');
  });

  test('POST /auth/login - success', async () => {
    const res = await request(app).post('/auth/login').send({
      email: 'test@example.com',
      password: 'password123',
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body).toHaveProperty('token');
  });
});
```

---

# 📈 Performance Optimization

## 1. Database Indexing:

```javascript
// في User model
userSchema.index({ email: 1 });
userSchema.index({ provider: 1, providerId: 1 });
userSchema.index({ role: 1 });
```

## 2. Caching مع Redis:

```bash
npm install redis
```

```javascript
const redis = require('redis');
const client = redis.createClient();

// Cache user data
async function getUserById(id) {
  // تحقق من cache أولاً
  const cached = await client.get(`user:${id}`);
  if (cached) return JSON.parse(cached);

  // جلب من قاعدة البيانات
  const user = await User.findById(id);

  // حفظ في cache
  await client.set(`user:${id}`, JSON.stringify(user), {
    EX: 3600, // ساعة واحدة
  });

  return user;
}
```

---

# 🔍 Monitoring & Analytics

## Health Check متقدم:

```javascript
app.get('/health', async (req, res) => {
  const health = {
    uptime: process.uptime(),
    timestamp: Date.now(),
    status: 'OK',
    checks: {
      database: 'unknown',
      memory: process.memoryUsage(),
      cpu: process.cpuUsage(),
    },
  };

  // Check database
  try {
    await mongoose.connection.db.admin().ping();
    health.checks.database = 'connected';
  } catch (error) {
    health.checks.database = 'disconnected';
    health.status = 'ERROR';
  }

  const statusCode = health.status === 'OK' ? 200 : 503;
  res.status(statusCode).json(health);
});
```

---

**هذه التحسينات ستجعل التطبيق جاهزاً للإنتاج! 🚀**
