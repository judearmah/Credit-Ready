const mongoose = require('mongoose');

const extractedItemSchema = new mongoose.Schema(
  {
    id: String,
    date: String,
    type: { type: String, enum: ['revenue', 'expense'] },
    category: String,
    description: String,
    amount: Number,
  },
  { _id: false }
);

const documentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    fileName: { type: String, required: true, trim: true },
    fileType: { type: String, default: 'text/plain' },
    fileSize: { type: Number, default: 0 },
    docCategory: { type: String, default: 'Bank Statement', trim: true },
    // Stored file payload as a data URL (used for verification picture uploads).
    content: { type: String, default: '' },
    uploadedAt: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ['pending', 'extracted', 'verified', 'rejected'],
      default: 'extracted',
    },
    importedCount: { type: Number, default: 0 },
    extraction: {
      confidence: { type: Number, default: 0.85 },
      extractionMethod: { type: String, default: 'Structured Text Parser' },
      issuer: { type: String, default: '' },
      period: { type: String, default: '' },
      summary: {
        totalCredits: { type: Number, default: 0 },
        totalDebits: { type: Number, default: 0 },
        transactionCount: { type: Number, default: 0 },
      },
      items: [extractedItemSchema],
    },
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

module.exports = mongoose.model('Document', documentSchema);
