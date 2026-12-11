const mongoose = require('mongoose');

const businessProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    businessName: { type: String, required: true, trim: true },
    industry: { type: String, default: 'General Commerce', trim: true },
    registrationNumber: { type: String, default: 'PENDING', trim: true },
    yearsInOperation: { type: Number, default: 1, min: 0 },
    employees: { type: Number, default: 1, min: 0 },
    targetLoanAmount: { type: Number, default: 0, min: 0 },
    loanPurpose: { type: String, default: 'Working capital', trim: true },
    currency: { type: String, default: 'GHS', trim: true },
    startingCashBalance: { type: Number, default: 0 },
    // KYC & Business Verification
    tinNumber: { type: String, default: '', trim: true },
    ghanaCardNumber: { type: String, default: '', trim: true },
    directorFullName: { type: String, default: '', trim: true },
    directorPhone: { type: String, default: '', trim: true },
    businessAddress: { type: String, default: '', trim: true },
    digitalAddress: { type: String, default: '', trim: true },
    cityRegion: { type: String, default: '', trim: true },
    bankName: { type: String, default: '', trim: true },
    bankAccountLast4: { type: String, default: '', trim: true },
    verificationStatus: {
      type: String,
      enum: ['unverified', 'pending', 'verified', 'rejected'],
      default: 'unverified',
    },
    verificationNotes: { type: String, default: '', trim: true },
    reviewedBy: { type: String, default: '', trim: true },
    verificationChecks: {
      registrationValid: { type: Boolean, default: false },
      ghanaCardValid: { type: Boolean, default: false },
      tinValid: { type: Boolean, default: false },
      addressProvided: { type: Boolean, default: false },
    },
    verifiedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

module.exports = mongoose.model('BusinessProfile', businessProfileSchema);
