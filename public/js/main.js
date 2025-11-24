/**
 * 🎨 MAIN JAVASCRIPT FILE
 * =======================
 *
 * وظائف JavaScript عامة لجميع الصفحات
 */

// ═══════════════════════════════════════════════════════════════
// 🔧 UTILITY FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * عرض رسالة تنبيه
 * @param {string} message - الرسالة
 * @param {string} type - نوع الرسالة (success, error, info, warning)
 */
function showAlert(message, type = 'info') {
  // إنشاء عنصر alert
  const alert = document.createElement('div');
  alert.className = `alert alert-${type}`;
  alert.textContent = message;
  alert.style.position = 'fixed';
  alert.style.top = '20px';
  alert.style.right = '20px';
  alert.style.zIndex = '9999';
  alert.style.minWidth = '300px';
  alert.style.animation = 'slideIn 0.3s ease-out';

  document.body.appendChild(alert);

  // إخفاء بعد 5 ثوانٍ
  setTimeout(() => {
    alert.style.animation = 'slideOut 0.3s ease-in';
    setTimeout(() => {
      document.body.removeChild(alert);
    }, 300);
  }, 5000);
}

/**
 * التحقق من حالة المصادقة
 * @returns {Promise<Object>} بيانات المصادقة
 */
async function checkAuth() {
  try {
    const response = await fetch('/auth/check', {
      credentials: 'include',
    });
    return await response.json();
  } catch (error) {
    console.error('Check auth error:', error);
    return { isAuthenticated: false };
  }
}

/**
 * تنسيق التاريخ
 * @param {string} dateString - التاريخ
 * @returns {string} التاريخ المُنسق
 */
function formatDate(dateString) {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('ar-EG', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/**
 * نسخ نص إلى الحافظة
 * @param {string} text - النص المراد نسخه
 */
function copyToClipboard(text) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();

  try {
    document.execCommand('copy');
    showAlert('✅ تم النسخ بنجاح!', 'success');
  } catch (err) {
    showAlert('❌ فشل النسخ', 'error');
  }

  document.body.removeChild(textarea);
}

// ═══════════════════════════════════════════════════════════════
// 🔐 AUTHENTICATION HELPERS
// ═══════════════════════════════════════════════════════════════

/**
 * حفظ بيانات المستخدم في localStorage
 * @param {Object} user - بيانات المستخدم
 * @param {string} token - JWT token
 */
function saveUserData(user, token) {
  if (user) {
    localStorage.setItem('user', JSON.stringify(user));
  }
  if (token) {
    localStorage.setItem('token', token);
  }
}

/**
 * الحصول على بيانات المستخدم من localStorage
 * @returns {Object|null} بيانات المستخدم
 */
function getUserData() {
  const userStr = localStorage.getItem('user');
  return userStr ? JSON.parse(userStr) : null;
}

/**
 * الحصول على JWT token من localStorage
 * @returns {string|null} JWT token
 */
function getToken() {
  return localStorage.getItem('token');
}

/**
 * مسح بيانات المصادقة
 */
function clearAuthData() {
  localStorage.removeItem('user');
  localStorage.removeItem('token');
}

/**
 * تسجيل الخروج
 */
async function logout() {
  try {
    await fetch('/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
  } catch (error) {
    console.error('Logout error:', error);
  } finally {
    clearAuthData();
    window.location.href = '/login.html';
  }
}

// ═══════════════════════════════════════════════════════════════
// 🌐 API HELPERS
// ═══════════════════════════════════════════════════════════════

/**
 * إرسال طلب API مع المصادقة
 * @param {string} url - الـ URL
 * @param {Object} options - خيارات fetch
 * @returns {Promise<Response>}
 */
async function authenticatedFetch(url, options = {}) {
  const token = getToken();
  const defaultOptions = {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
  };

  return fetch(url, { ...defaultOptions, ...options });
}

// ═══════════════════════════════════════════════════════════════
// 🎨 UI HELPERS
// ═══════════════════════════════════════════════════════════════

/**
 * عرض Spinner على الزر
 * @param {HTMLButtonElement} button - الزر
 * @param {boolean} show - عرض أو إخفاء
 */
function toggleButtonSpinner(button, show) {
  const text = button.querySelector('.btn-text');
  const spinner = button.querySelector('.spinner');

  if (show) {
    button.disabled = true;
    if (text) text.style.display = 'none';
    if (spinner) spinner.style.display = 'inline-block';
  } else {
    button.disabled = false;
    if (text) text.style.display = 'inline-block';
    if (spinner) spinner.style.display = 'none';
  }
}

/**
 * Validation لحقول Form
 * @param {HTMLFormElement} form - الـ form
 * @returns {boolean} هل الـ form صالح؟
 */
function validateForm(form) {
  const inputs = form.querySelectorAll('input[required]');
  let isValid = true;

  inputs.forEach((input) => {
    if (!input.value.trim()) {
      isValid = false;
      input.classList.add('error');

      // إزالة الـ error class عند الكتابة
      input.addEventListener(
        'input',
        () => {
          input.classList.remove('error');
        },
        { once: true }
      );
    }
  });

  return isValid;
}

// ═══════════════════════════════════════════════════════════════
// 📱 RESPONSIVE MENU (للموبايل)
// ═══════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
  // Hamburger menu للموبايل
  const navToggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.nav');

  if (navToggle && nav) {
    navToggle.addEventListener('click', () => {
      nav.classList.toggle('active');
    });
  }

  // إغلاق القائمة عند الضغط خارجها
  document.addEventListener('click', (e) => {
    if (nav && !nav.contains(e.target) && !navToggle.contains(e.target)) {
      nav.classList.remove('active');
    }
  });
});

// ═══════════════════════════════════════════════════════════════
// 🎬 ANIMATIONS
// ═══════════════════════════════════════════════════════════════

// Smooth scroll للـ anchor links
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', function (e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      target.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  });
});

// Fade in animation للعناصر
const observerOptions = {
  threshold: 0.1,
  rootMargin: '0px 0px -50px 0px',
};

const fadeInObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
      fadeInObserver.unobserve(entry.target);
    }
  });
}, observerOptions);

// تطبيق animation على العناصر
document
  .querySelectorAll('.feature-card, .strategy-card, .doc-card')
  .forEach((el) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity 0.5s, transform 0.5s';
    fadeInObserver.observe(el);
  });

// ═══════════════════════════════════════════════════════════════
// 💾 LOCAL STORAGE HELPER
// ═══════════════════════════════════════════════════════════════

/**
 * حفظ في localStorage مع error handling
 * @param {string} key - المفتاح
 * @param {any} value - القيمة
 */
function safeSetItem(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error('localStorage error:', error);
  }
}

/**
 * قراءة من localStorage مع error handling
 * @param {string} key - المفتاح
 * @returns {any} القيمة
 */
function safeGetItem(key) {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : null;
  } catch (error) {
    console.error('localStorage error:', error);
    return null;
  }
}

// ═══════════════════════════════════════════════════════════════
// 🔔 NOTIFICATIONS
// ═══════════════════════════════════════════════════════════════

/**
 * طلب إذن للإشعارات
 */
async function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }
  return Notification.permission === 'granted';
}

/**
 * إرسال إشعار
 * @param {string} title - العنوان
 * @param {Object} options - خيارات الإشعار
 */
function sendNotification(title, options = {}) {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, {
      icon: '/favicon.ico',
      ...options,
    });
  }
}

// ═══════════════════════════════════════════════════════════════
// 🌓 DARK MODE (للمستقبل)
// ═══════════════════════════════════════════════════════════════

/**
 * تفعيل/تعطيل Dark Mode
 * @param {boolean} enable - تفعيل أو لا
 */
function toggleDarkMode(enable) {
  if (enable) {
    document.body.classList.add('dark-mode');
    localStorage.setItem('darkMode', 'enabled');
  } else {
    document.body.classList.remove('dark-mode');
    localStorage.setItem('darkMode', 'disabled');
  }
}

// تحميل تفضيل Dark Mode
if (localStorage.getItem('darkMode') === 'enabled') {
  toggleDarkMode(true);
}

// ═══════════════════════════════════════════════════════════════
// 🐛 ERROR TRACKING (للتطوير)
// ═══════════════════════════════════════════════════════════════

window.addEventListener('error', (e) => {
  console.error('Global error:', e.error);
  // في production: أرسل للـ error tracking service
  // مثل: Sentry, Rollbar, etc.
});

window.addEventListener('unhandledrejection', (e) => {
  console.error('Unhandled promise rejection:', e.reason);
});

// ═══════════════════════════════════════════════════════════════
// 📊 ANALYTICS (للمستقبل)
// ═══════════════════════════════════════════════════════════════

/**
 * تتبع حدث
 * @param {string} eventName - اسم الحدث
 * @param {Object} properties - خصائص إضافية
 */
function trackEvent(eventName, properties = {}) {
  // في production: أرسل للـ analytics service
  // مثل: Google Analytics, Mixpanel, etc.
  console.log('Track event:', eventName, properties);
}

// ═══════════════════════════════════════════════════════════════
// 🎯 EXPORTS (إذا استخدمت modules)
// ═══════════════════════════════════════════════════════════════

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    showAlert,
    checkAuth,
    formatDate,
    copyToClipboard,
    saveUserData,
    getUserData,
    getToken,
    clearAuthData,
    logout,
    authenticatedFetch,
    toggleButtonSpinner,
    validateForm,
  };
}
