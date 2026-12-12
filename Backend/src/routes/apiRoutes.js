const express = require('express');
const BusinessProfile = require('../models/BusinessProfile');
const FinancialRecord = require('../models/FinancialRecord');
const Document = require('../models/Document');
const { requireAuth } = require('../middleware/auth');
const { analyzeFinancialHealth, computeCreditReadiness } = require('../analytics');
const { extractDocument } = require('../extractor');

const router = express.Router();

router.use(requireAuth);

// Attachment payloads arrive as data URLs; cap stored size (~6MB file).
const MAX_DATA_URL_CHARS = 8_000_000;

function sanitizeAttachment(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const fileName = String(raw.fileName || '').trim();
  if (!fileName) return null;
  return {
    fileName: fileName.slice(0, 200),
    fileType: String(raw.fileType || '').slice(0, 100),
    fileSize: Number(raw.fileSize) || 0,
    content:
      typeof raw.content === 'string' && raw.content.length <= MAX_DATA_URL_CHARS
        ? raw.content
        : '',
  };
}

async function buildDashboardPayload(user) {
  let profileDoc = await BusinessProfile.findOne({ user: user._id });
  if (!profileDoc) {
    profileDoc = await BusinessProfile.create({
      user: user._id,
      businessName: user.businessName || 'My Small Business',
    });
  }

  const [recordDocs, documentDocs] = await Promise.all([
    FinancialRecord.find({ user: user._id }).sort({ date: -1, createdAt: -1 }),
    Document.find({ user: user._id }).sort({ uploadedAt: -1, createdAt: -1 }),
  ]);

  const profile = profileDoc.toJSON();
  const records = recordDocs.map((r) => r.toJSON());
  const documents = documentDocs.map((d) => d.toJSON());

  const financialHealth = analyzeFinancialHealth(profile, records);
  const creditReadiness = computeCreditReadiness(
    profile,
    records,
    documents,
    financialHealth
  );

  return {
    user: user.toJSON(),
    profile,
    records,
    documents,
    financialHealth,
    creditReadiness,
  };
}

/* ---------------- Dashboard & Profile ---------------- */

router.get('/dashboard', async (req, res) => {
  try {
    res.json(await buildDashboardPayload(req.user));
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load dashboard.' });
  }
});

router.get('/profile', async (req, res) => {
  try {
    const profile = await BusinessProfile.findOne({ user: req.user._id });
    if (!profile) return res.status(404).json({ error: 'Profile not found.' });
    res.json(profile.toJSON());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/profile', async (req, res) => {
  try {
    const allowed = [
      'businessName',
      'industry',
      // registrationNumber intentionally excluded: it can only be set via
      // POST /verification/submit (Business Verification page).
      'yearsInOperation',
      'employees',
      'targetLoanAmount',
      'loanPurpose',
      'currency',
      'startingCashBalance',
      'tinNumber',
      'ghanaCardNumber',
      'directorFullName',
      'directorPhone',
      'businessAddress',
      'digitalAddress',
      'cityRegion',
      'bankName',
      'bankAccountLast4',
    ];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    await BusinessProfile.findOneAndUpdate(
      { user: req.user._id },
      { $set: updates },
      { new: true, upsert: true, runValidators: true }
    );

    res.json(await buildDashboardPayload(req.user));
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to update profile.' });
  }
});

router.post('/verification/submit', async (req, res) => {
  try {
    const {
      businessName,
      registrationNumber,
      tinNumber,
      ghanaCardNumber,
      directorFullName,
      directorPhone,
      businessAddress,
      digitalAddress,
      cityRegion,
      bankName,
      bankAccountLast4,
    } = req.body || {};

    const regTrimmed = String(registrationNumber || '').trim();
    const tinTrimmed = String(tinNumber || '').trim();
    const ghanaCardTrimmed = String(ghanaCardNumber || '').trim().toUpperCase();
    const directorTrimmed = String(directorFullName || '').trim();
    const addressTrimmed = String(businessAddress || '').trim();

    const registrationValid =
      regTrimmed.length >= 5 && regTrimmed.toUpperCase() !== 'PENDING';
    const ghanaCardValid = /^GHA-\d{9}-\d$/.test(ghanaCardTrimmed);
    const tinValid = /^[A-Z0-9]{8,15}$/i.test(tinTrimmed);
    const addressProvided = Boolean(addressTrimmed && directorTrimmed);

    const updates = {
      ...(businessName ? { businessName: String(businessName).trim() } : {}),
      registrationNumber: regTrimmed || 'PENDING',
      tinNumber: tinTrimmed,
      ghanaCardNumber: ghanaCardTrimmed,
      directorFullName: directorTrimmed,
      directorPhone: String(directorPhone || '').trim(),
      businessAddress: addressTrimmed,
      digitalAddress: String(digitalAddress || '').trim().toUpperCase(),
      cityRegion: String(cityRegion || '').trim(),
      bankName: String(bankName || '').trim(),
      bankAccountLast4: String(bankAccountLast4 || '').trim().slice(-4),
      verificationChecks: {
        registrationValid,
        ghanaCardValid,
        tinValid,
        addressProvided,
      },
      verificationStatus: 'pending',
      verificationNotes: allPassed
        ? 'Submitted with valid formats. Awaiting admin approval.'
        : 'Submitted with incomplete format checks. Please update highlighted fields.',
      verifiedAt: null,
    };

    await BusinessProfile.findOneAndUpdate(
      { user: req.user._id },
      { $set: updates },
      { new: true, upsert: true, runValidators: true }
    );

    res.json(await buildDashboardPayload(req.user));
  } catch (err) {
    res.status(400).json({ error: err.message || 'Verification submission failed.' });
  }
});

/* ---------------- Verification Documents (pictures for admin review) ---------------- */

const VERIFICATION_DOC_CATEGORIES = [
  'Business Registration Certificate',
  '6-Month Bank Statement',
  'Tax Return',
];

router.post('/verification/documents', async (req, res) => {
  try {
    const { docCategory, fileName, fileType, fileSize, content } = req.body || {};
    if (!VERIFICATION_DOC_CATEGORIES.includes(docCategory)) {
      return res.status(400).json({ error: 'Invalid verification document type.' });
    }
    if (!fileName || typeof content !== 'string' || !content) {
      return res.status(400).json({ error: 'A picture/document file is required.' });
    }
    if (content.length > MAX_DATA_URL_CHARS) {
      return res
        .status(400)
        .json({ error: 'File is too large. Please upload a smaller picture (max ~5MB).' });
    }

    // One active document per slot — uploading replaces the previous picture.
    await Document.deleteMany({ user: req.user._id, docCategory });

    await Document.create({
      user: req.user._id,
      fileName: String(fileName).slice(0, 200),
      fileType: fileType || 'image/jpeg',
      fileSize: Number(fileSize) || 0,
      docCategory,
      content,
      uploadedAt: new Date(),
      status: 'pending',
    });

    res.status(201).json(await buildDashboardPayload(req.user));
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to upload document.' });
  }
});

router.delete('/verification/documents/:id', async (req, res) => {
  try {
    const deleted = await Document.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!deleted) return res.status(404).json({ error: 'Document not found.' });
    res.json(await buildDashboardPayload(req.user));
  } catch {
    res.status(404).json({ error: 'Document not found.' });
  }
});

/* ---------------- Financial Records CRUD ---------------- */

router.get('/records', async (req, res) => {
  try {
    const records = await FinancialRecord.find({ user: req.user._id }).sort({
      date: -1,
      createdAt: -1,
    });
    res.json(records.map((r) => r.toJSON()));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/records/:id', async (req, res) => {
  try {
    const record = await FinancialRecord.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!record) return res.status(404).json({ error: 'Record not found.' });
    res.json(record.toJSON());
  } catch {
    res.status(404).json({ error: 'Record not found.' });
  }
});

router.post('/records', async (req, res) => {
  try {
    const { date, type, category, description, amount, source, verified, attachment } = req.body || {};
    if (!date || !type || !description || amount === undefined) {
      return res.status(400).json({ error: 'date, type, description, and amount are required.' });
    }
    const numericAmount = Math.abs(Number(amount));
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ error: 'amount must be a positive number.' });
    }

    await FinancialRecord.create({
      user: req.user._id,
      date,
      type: type === 'revenue' ? 'revenue' : 'expense',
      category: category || (type === 'revenue' ? 'Operating Revenue' : 'Operating Expense'),
      description: String(description).trim(),
      amount: Math.round(numericAmount * 100) / 100,
      source: source || 'Manual Entry',
      verified: Boolean(verified),
      attachment: sanitizeAttachment(attachment),
    });

    res.status(201).json(await buildDashboardPayload(req.user));
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to create record.' });
  }
});

router.put('/records/:id', async (req, res) => {
  try {
    const existing = await FinancialRecord.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!existing) return res.status(404).json({ error: 'Record not found.' });

    if (req.body.amount !== undefined) {
      const nextAmount = Math.round(Math.abs(Number(req.body.amount)) * 100) / 100;
      if (Number.isNaN(nextAmount) || nextAmount <= 0) {
        return res.status(400).json({ error: 'amount must be a positive number.' });
      }
      existing.amount = nextAmount;
    }
    if (req.body.date !== undefined) existing.date = req.body.date;
    if (req.body.type !== undefined) {
      existing.type = req.body.type === 'revenue' ? 'revenue' : 'expense';
    }
    if (req.body.category !== undefined) existing.category = req.body.category;
    if (req.body.description !== undefined) {
      existing.description = String(req.body.description).trim();
    }
    if (req.body.source !== undefined) existing.source = req.body.source;
    if (req.body.verified !== undefined) existing.verified = Boolean(req.body.verified);
    if (req.body.attachment !== undefined) {
      existing.attachment = sanitizeAttachment(req.body.attachment);
    }

    await existing.save();
    res.json(await buildDashboardPayload(req.user));
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to update record.' });
  }
});

router.delete('/records/:id', async (req, res) => {
  try {
    const deleted = await FinancialRecord.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!deleted) return res.status(404).json({ error: 'Record not found.' });
    res.json(await buildDashboardPayload(req.user));
  } catch {
    res.status(404).json({ error: 'Record not found.' });
  }
});

/* ---------------- Documents & Extraction CRUD ---------------- */

router.get('/documents', async (req, res) => {
  try {
    const docs = await Document.find({ user: req.user._id }).sort({
      uploadedAt: -1,
      createdAt: -1,
    });
    res.json(docs.map((d) => d.toJSON()));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/documents/:id', async (req, res) => {
  try {
    const doc = await Document.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!doc) return res.status(404).json({ error: 'Document not found.' });
    res.json(doc.toJSON());
  } catch {
    res.status(404).json({ error: 'Document not found.' });
  }
});

router.post('/documents/upload', async (req, res) => {
  try {
    const { fileName, fileType, fileSize, docCategory, content } = req.body || {};
    if (!fileName) {
      return res.status(400).json({ error: 'fileName is required.' });
    }

    const extraction = extractDocument({
      fileName,
      fileType,
      docCategory,
      content: content || '',
    });

    const doc = await Document.create({
      user: req.user._id,
      fileName,
      fileType: fileType || 'text/plain',
      fileSize: Number(fileSize) || (content ? content.length : 0),
      docCategory: docCategory || 'Bank Statement',
      uploadedAt: new Date(),
      status: extraction.items.length > 0 ? 'extracted' : 'verified',
      importedCount: 0,
      extraction,
    });

    res.status(201).json({
      document: doc.toJSON(),
      dashboard: await buildDashboardPayload(req.user),
    });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to upload document.' });
  }
});

router.put('/documents/:id', async (req, res) => {
  try {
    const doc = await Document.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!doc) return res.status(404).json({ error: 'Document not found.' });

    if (req.body.docCategory !== undefined) doc.docCategory = req.body.docCategory;
    if (req.body.status !== undefined) doc.status = req.body.status;
    if (req.body.fileName !== undefined) doc.fileName = String(req.body.fileName).trim();

    await doc.save();
    res.json(await buildDashboardPayload(req.user));
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to update document.' });
  }
});

router.post('/documents/:id/import', async (req, res) => {
  try {
    const doc = await Document.findOne({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!doc) return res.status(404).json({ error: 'Document not found.' });

    const selectedIds = Array.isArray(req.body.itemIds) ? req.body.itemIds : null;
    const itemsToImport = (doc.extraction?.items || []).filter((item) =>
      selectedIds ? selectedIds.includes(item.id) : true
    );

    if (itemsToImport.length > 0) {
      await FinancialRecord.insertMany(
        itemsToImport.map((item) => ({
          user: req.user._id,
          date: item.date,
          type: item.type,
          category: item.category,
          description: item.description,
          amount: item.amount,
          source: doc.docCategory || 'Document Extraction',
          verified: true,
        }))
      );
    }

    doc.status = 'verified';
    doc.importedCount = (doc.importedCount || 0) + itemsToImport.length;
    await doc.save();

    res.json(await buildDashboardPayload(req.user));
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to import extracted items.' });
  }
});

router.delete('/documents/:id', async (req, res) => {
  try {
    const deleted = await Document.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!deleted) return res.status(404).json({ error: 'Document not found.' });
    res.json(await buildDashboardPayload(req.user));
  } catch {
    res.status(404).json({ error: 'Document not found.' });
  }
});

/* ---------------- Report & Demo Reset ---------------- */

router.get('/profile-report', async (req, res) => {
  try {
    const payload = await buildDashboardPayload(req.user);
    res.json({
      generatedAt: new Date().toISOString(),
      reportVersion: '1.0',
      ...payload,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
