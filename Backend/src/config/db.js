const dns = require('dns');
const mongoose = require('mongoose');
const User = require('../models/User');
const BusinessProfile = require('../models/BusinessProfile');
const FinancialRecord = require('../models/FinancialRecord');
const Document = require('../models/Document');
const {
  INITIAL_BUSINESS_PROFILE,
  INITIAL_RECORDS,
  INITIAL_DOCUMENTS,
} = require('../seed');

async function seedDemoWorkspaceForUser(user) {
  await BusinessProfile.findOneAndUpdate(
    { user: user._id },
    {
      user: user._id,
      businessName: INITIAL_BUSINESS_PROFILE.businessName,
      industry: INITIAL_BUSINESS_PROFILE.industry,
      registrationNumber: INITIAL_BUSINESS_PROFILE.registrationNumber,
      yearsInOperation: INITIAL_BUSINESS_PROFILE.yearsInOperation,
      employees: INITIAL_BUSINESS_PROFILE.employees,
      targetLoanAmount: INITIAL_BUSINESS_PROFILE.targetLoanAmount,
      loanPurpose: INITIAL_BUSINESS_PROFILE.loanPurpose,
      currency: INITIAL_BUSINESS_PROFILE.currency,
      startingCashBalance: INITIAL_BUSINESS_PROFILE.startingCashBalance,
    },
    { upsert: true, new: true }
  );

  await FinancialRecord.deleteMany({ user: user._id });
  await FinancialRecord.insertMany(
    INITIAL_RECORDS.map((r) => ({
      user: user._id,
      date: r.date,
      type: r.type,
      category: r.category,
      description: r.description,
      amount: r.amount,
      source: r.source,
      verified: r.verified,
    }))
  );

  await Document.deleteMany({ user: user._id });
  await Document.insertMany(
    INITIAL_DOCUMENTS.map((d) => ({
      user: user._id,
      fileName: d.fileName,
      fileType: d.fileType,
      fileSize: d.fileSize,
      docCategory: d.docCategory,
      uploadedAt: d.uploadedAt ? new Date(d.uploadedAt) : new Date(),
      status: d.status,
      importedCount: d.importedCount,
      extraction: d.extraction,
    }))
  );
}

async function ensureDemoUser() {
  const existing = await User.findOne({ email: 'demo@creditready.io' });
  if (existing) return existing;

  const demoUser = await User.create({
    name: 'Kofi Mensah',
    email: 'demo@creditready.io',
    password: process.env.DEMO_PASSWORD || 'DemoPass123!',
    businessName: INITIAL_BUSINESS_PROFILE.businessName,
  });

  await seedDemoWorkspaceForUser(demoUser);
  console.log('Seeded demo user (demo@creditready.io) in MongoDB');
  return demoUser;
}

async function ensureAdminUser() {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@creditready.io';
  const existing = await User.findOne({ email: adminEmail });
  if (existing) {
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      await existing.save();
    }
    return existing;
  }

  const isProduction = process.env.NODE_ENV === 'production';
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminPassword && isProduction) {
    console.warn(
      '[security] ADMIN_PASSWORD is not set — admin account NOT created in production. ' +
        'Set ADMIN_EMAIL and ADMIN_PASSWORD environment variables, then restart.'
    );
    return null;
  }

  const adminUser = await User.create({
    name: 'CreditReady Admin',
    email: adminEmail,
    password: adminPassword || 'AdminPass123!',
    businessName: 'CreditReady Verification Desk',
    role: 'admin',
  });
  console.log(`Admin account ready: ${adminEmail}`);
  return adminUser;
}

async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/creditready';
  if (uri.startsWith('mongodb+srv://')) {
    // Windows/local router DNS often refuses SRV lookups; use public DNS resolvers for Atlas SRV
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }
  await mongoose.connect(uri);
  console.log(`MongoDB connected: ${mongoose.connection.host}`);
  await ensureAdminUser();
  // Seed the demo workspace only when explicitly enabled (e.g. ENABLE_DEMO_SEED=true).
  // Leave disabled (default) for public production deployments.
  if (process.env.ENABLE_DEMO_SEED === 'true') {
    await ensureDemoUser();
  }
}

module.exports = {
  connectDB,
  seedDemoWorkspaceForUser,
};
