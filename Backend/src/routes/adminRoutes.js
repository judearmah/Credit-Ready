const express = require('express');
const User = require('../models/User');
const BusinessProfile = require('../models/BusinessProfile');
const FinancialRecord = require('../models/FinancialRecord');
const Document = require('../models/Document');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { analyzeFinancialHealth, computeCreditReadiness } = require('../analytics');

const router = express.Router();

router.use(requireAuth, requireAdmin);

router.get('/businesses', async (_req, res) => {
  try {
    const profiles = await BusinessProfile.find()
      .populate('user', 'name email role')
      .sort({ updatedAt: -1 });

    const enriched = await Promise.all(
      profiles
        .filter((p) => p.user && p.user.role !== 'admin')
        .map(async (p) => {
          const [records, docs] = await Promise.all([
            FinancialRecord.find({ user: p.user._id }),
            Document.find({ user: p.user._id }),
          ]);
          const profileObj = p.toJSON();
          const health = analyzeFinancialHealth(
            profileObj,
            records.map((r) => r.toJSON())
          );
          const readiness = computeCreditReadiness(
            profileObj,
            records.map((r) => r.toJSON()),
            docs.map((d) => d.toJSON()),
            health
          );
          return {
            ...profileObj,
            owner: {
              id: p.user._id.toString(),
              name: p.user.name,
              email: p.user.email,
            },
            stats: {
              recordCount: records.length,
              documentCount: docs.length,
              creditScore: readiness.score,
              creditTier: readiness.tier,
              totalRevenue: health.summary.totalRevenue,
            },
          };
        })
    );

    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load businesses.' });
  }
});

router.put('/businesses/:profileId/review', async (req, res) => {
  try {
    const { status, notes } = req.body || {};
    if (!['verified', 'rejected', 'pending'].includes(status)) {
      return res
        .status(400)
        .json({ error: 'status must be verified, rejected, or pending.' });
    }

    const profile = await BusinessProfile.findById(req.params.profileId);
    if (!profile) {
      return res.status(404).json({ error: 'Business profile not found.' });
    }

    profile.verificationStatus = status;
    profile.verificationNotes = String(notes || '').trim();
    profile.reviewedBy = req.user.email;
    profile.verifiedAt = status === 'verified' ? new Date() : null;

    if (status === 'verified') {
      profile.verificationChecks = {
        registrationValid: true,
        ghanaCardValid: true,
        tinValid: true,
        addressProvided: true,
      };
    }

    await profile.save();
    res.json(profile.toJSON());
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to review business.' });
  }
});

router.delete('/businesses/:profileId', async (req, res) => {
  try {
    const profile = await BusinessProfile.findById(req.params.profileId);
    if (!profile) {
      return res.status(404).json({ error: 'Business profile not found.' });
    }

    const userId = profile.user;

    // Delete associated data
    await FinancialRecord.deleteMany({ user: userId });
    await Document.deleteMany({ user: userId });
    await BusinessProfile.findByIdAndDelete(profile._id);
    await User.findByIdAndDelete(userId);

    res.json({ ok: true, message: 'Account deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to delete account.' });
  }
});

router.get('/businesses/:profileId/documents', async (req, res) => {
  try {
    const profile = await BusinessProfile.findById(req.params.profileId);
    if (!profile) {
      return res.status(404).json({ error: 'Business profile not found.' });
    }
    const docs = await Document.find({ user: profile.user }).sort({
      uploadedAt: -1,
      createdAt: -1,
    });
    res.json(docs.map((d) => d.toJSON()));
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load documents.' });
  }
});

router.put('/documents/:docId/review', async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!['verified', 'rejected', 'pending'].includes(status)) {
      return res
        .status(400)
        .json({ error: 'status must be verified, rejected, or pending.' });
    }
    const doc = await Document.findById(req.params.docId);
    if (!doc) {
      return res.status(404).json({ error: 'Document not found.' });
    }
    doc.status = status;
    await doc.save();
    res.json(doc.toJSON());
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to review document.' });
  }
});

module.exports = router;
