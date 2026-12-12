const mongoose = require('mongoose');

const attachmentSchema = new mongoose.Schema(
  {
    fileName: { type: String, default: '' },
    fileType: { type: String, default: '' },
    fileSize: { type: Number, default: 0 },
    // Data URL of the attached photo/document (optional).
    content: { type: String, default: '' },
  },
  { _id: false }
);

const financialRecordSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    date: { type: String, required: true },
    type: {
      type: String,
      enum: ['revenue', 'expense'],
      required: true,
    },
    category: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0.01 },
    source: { type: String, default: 'Manual Entry', trim: true },
    verified: { type: Boolean, default: false },
    attachment: { type: attachmentSchema, default: null },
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

module.exports = mongoose.model('FinancialRecord', financialRecordSchema);
