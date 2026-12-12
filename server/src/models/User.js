import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    // Personal Information
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    age: {
      type: Number,
      min: 13,
      max: 120,
      default: null,
    },
    gender: {
      type: String,
      enum: ['', 'Male', 'Female', 'Non-binary', 'Prefer not to say', 'Other'],
      default: '',
    },
    avatarUrl: {
      type: String,
      default: '',
    },

    // Auth & Security
    passwordHash: {
      type: String,
      select: false,
      default: null,
    },
    authProviders: {
      googleId: { type: String, default: null, index: true, sparse: true },
      githubId: { type: String, default: null, index: true, sparse: true },
    },
    onboardingCompleted: {
      type: Boolean,
      default: false,
    },

    // Education Information
    schoolName: {
      type: String,
      trim: true,
      default: '',
      maxlength: 140,
    },
    courseDepartment: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    educationLevel: {
      type: String,
      trim: true,
      default: '',
      maxlength: 80,
    },
    academicYear: {
      type: String,
      trim: true,
      default: '',
      maxlength: 50,
    },
    semester: {
      type: String,
      trim: true,
      default: '',
      maxlength: 50,
    },

    // Financial Information
    monthlyIncome: {
      type: Number,
      min: 0,
      default: 0,
    },
    incomeSource: {
      type: String,
      trim: true,
      default: '',
      maxlength: 80,
    },
    familySupport: {
      type: Number,
      min: 0,
      default: 0,
    },
    expectedMonthlyExpenses: {
      type: Number,
      min: 0,
      default: 0,
    },
    initialSavings: {
      type: Number,
      min: 0,
      default: 0,
    },
    monthlySavingsTarget: {
      type: Number,
      min: 0,
      default: 0,
    },

    // Financial Goals
    savingsGoal: {
      type: String,
      trim: true,
      default: '',
      maxlength: 140,
    },
    targetAmount: {
      type: Number,
      min: 0,
      default: 0,
    },
    targetDate: {
      type: Date,
      default: null,
    },

    // Settings & Preferences
    currency: {
      type: String,
      enum: ['INR', 'USD', 'EUR', 'GBP', 'CAD', 'AUD'],
      default: 'INR',
    },
    theme: {
      type: String,
      enum: ['lavender', 'midnight', 'system'],
      default: 'lavender',
    },
    notifications: {
      budgetWarnings: { type: Boolean, default: true },
      savingsMilestones: { type: Boolean, default: true },
      monthlySummary: { type: Boolean, default: true },
    },
  },
  {
    timestamps: true,
  }
);

userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  const hasPassword = Boolean(this.passwordHash);
  delete obj.passwordHash;
  delete obj.__v;
  return {
    ...obj,
    hasPassword,
    connectedProviders: {
      google: Boolean(obj.authProviders?.googleId),
      github: Boolean(obj.authProviders?.githubId),
    },
  };
};

export const User = mongoose.model('User', userSchema);
