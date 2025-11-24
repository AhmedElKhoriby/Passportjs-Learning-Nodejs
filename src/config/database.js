/**
 * 🔐 USER MODEL
 * =============
 *
 * This model represents the user stored in the database.
 *
 * 📝 Fields:
 * - email: User's email (unique)
 * - password: Encrypted password
 * - name: Full name
 * - avatar: Profile picture URL
 * - provider: Registration method (local, google, facebook, etc.)
 * - providerId: Provider-specific ID (for OAuth users)
 * - role: User role (user, admin)
 * - isVerified: Email verification status
 * - resetPasswordToken: Password reset token
 * - resetPasswordExpire: Password reset token expiration time
 *
 * 🔧 Methods:
 * - comparePassword: Compare a plaintext password with the hashed one
 * - generateJWT: Generate a JWT token
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// 📋 Define the Schema
const userSchema = new mongoose.Schema(
  {
    // Email field
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true, // Must be unique
      lowercase: true, // Automatically convert to lowercase
      trim: true, // Remove leading/trailing spaces
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Invalid email format',
      ],
    },

    // Password (only for local strategy)
    password: {
      type: String,
      // Required only if provider = "local"
      minlength: [6, 'Password must be at least 6 characters long'],
      select: false, // Do not return this field in queries
    },

    // User name
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [50, 'Name cannot exceed 50 characters'],
    },

    // Profile avatar
    avatar: {
      type: String,
      default:
        'https://ui-avatars.com/api/?name=User&background=4F46E5&color=fff',
    },

    // Registration method
    provider: {
      type: String,
      enum: ['local', 'google', 'facebook', 'github'],
      default: 'local',
    },

    // Provider ID (Google ID, Facebook ID, etc.)
    providerId: {
      type: String,
      default: null,
    },

    // User role
    role: {
      type: String,
      enum: ['user', 'admin', 'moderator'],
      default: 'user',
    },

    // Email verification status
    isVerified: {
      type: Boolean,
      default: false,
    },

    // Password reset token
    resetPasswordToken: String,
    resetPasswordExpire: Date,

    // Last login timestamp
    lastLogin: {
      type: Date,
      default: Date.now,
    },
  },
  {
    // Automatically add createdAt & updatedAt
    timestamps: true,

    // Customize JSON output
    toJSON: {
      // Remove sensitive fields when converting to JSON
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
 * 🔒 MIDDLEWARE: Hash password before saving
 * ==========================================
 *
 * Runs before:
 * - user.save()
 * - User.create()
 *
 * Does NOT run with:
 * - User.findOneAndUpdate()
 * - User.updateOne()
 *
 * 💡 Why?
 * - To securely hash the password
 * - Uses bcrypt with 12 salt rounds
 */
userSchema.pre('save', async function (next) {
  // Only hash if the password was modified
  if (!this.isModified('password')) return next();

  // OAuth users do not need a password
  if (this.provider !== 'local') return next();

  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

/**
 * 🔍 METHOD: Compare password
 * ===========================
 *
 * @param {String} enteredPassword - The password entered by the user
 * @returns {Boolean} - True if the passwords match
 *
 * 💡 Why use a method?
 * - Reusability
 * - Clean and maintainable code
 *
 * 📝 Usage:
 * const isMatch = await user.comparePassword('password123');
 */
userSchema.methods.comparePassword = async function (enteredPassword) {
  // OAuth users do not have a password
  if (!this.password) return false;

  return await bcrypt.compare(enteredPassword, this.password);
};

/**
 * 🎫 METHOD: Generate JWT token
 * =============================
 *
 * @returns {String} - JWT token
 *
 * 💡 What do we include in the token?
 * - id: User ID
 * - email: User email
 * - role: User role (for authorization)
 *
 * ⚠️ Do NOT include:
 * - Password
 * - Highly sensitive data
 *
 * 📝 Usage:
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
 * 🔍 STATIC METHOD: Find or create OAuth user
 * ===========================================
 *
 * @param {Object} profile - Data received from the OAuth provider
 * @returns {Object} - The user
 *
 * 💡 Why static?
 * - Called on the model (User.findOrCreate)
 * - Not on a document instance
 */
userSchema.statics.findOrCreate = async function (profile) {
  const { provider, id, email, displayName, photo } = profile;

  // 1. Find existing user
  let user = await this.findOne({
    $or: [{ providerId: id, provider }, { email: email }],
  });

  // 2. If found, update lastLogin and avatar if needed
  if (user) {
    user.lastLogin = Date.now();

    if (photo && photo !== user.avatar) {
      user.avatar = photo;
    }

    await user.save();
    return user;
  }

  // 3. Create a new user
  user = await this.create({
    email: email,
    name: displayName,
    avatar: photo,
    provider: provider,
    providerId: id,
    isVerified: true, // OAuth users are verified by default
  });

  return user;
};

/**
 * 📊 INDEXES
 * ==========
 *
 * Used to speed up frequent queries.
 */

// Compound index for provider + providerId
userSchema.index({ provider: 1, providerId: 1 });

// Index for user role (e.g., filtering admins)
userSchema.index({ role: 1 });

/**
 * 📊 About Indexes:
 * =================
 *
 * What is an index?
 * - Similar to a book index
 * - Speeds up search queries
 *
 * When to use it?
 * - Fields frequently used in queries or filters
 *
 * ⚠️ Notes:
 * - Each index consumes extra storage
 * - Slightly slows down write operations
 * - Do NOT index everything
 *
 * 💡 Rule of thumb:
 * - Index fields you search by
 * - Do not index fields that change frequently
 */

const User = mongoose.model('User', userSchema);

module.exports = User;
