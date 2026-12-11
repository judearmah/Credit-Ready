import { useState } from 'react';
import { ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';

export default function VerificationTab({ dashboard, onSubmitVerification, busy }) {
  const { profile } = dashboard;
  const status = profile.verificationStatus || 'unverified';

  const [form, setForm] = useState({
    businessName: profile.businessName || '',
    registrationNumber: profile.registrationNumber === 'PENDING' ? '' : profile.registrationNumber || '',
    businessAddress: profile.businessAddress || '',
    ghanaCardNumber: profile.ghanaCardNumber || '',
    businessPhone: profile.businessPhone || '',
    ownerPhone: profile.ownerPhone || '',
    cityRegion: profile.cityRegion || '',
  });

  async function handleSubmit(e) {
    e.preventDefault();
    await onSubmitVerification(form);
  }

  return (
    <div className="tab-stack">
      {/* Status Banner */}
      <div className="card verification-banner">
        <div className="verification-banner-left">
          <div
            className={`verification-shield ${
              status === 'verified' ? 'shield-ok' : 'shield-pending'
            }`}
          >
            <ShieldCheck size={24} />
          </div>
          <div>
            <div className="verification-title-row">
              <h2 className="card-title">Business Verification</h2>
              <span
                className={`badge ${
                  status === 'verified'
                    ? 'badge-emerald'
                    : status === 'pending'
                    ? 'badge-amber'
                    : 'badge-rose'
                }`}
              >
                {status === 'verified'
                  ? 'Verified'
                  : status === 'pending'
                  ? 'Pending'
                  : 'Not Verified'}
              </span>
            </div>
            <p className="muted-text">
              {profile.verifiedAt
                ? `Verified on ${new Date(profile.verifiedAt).toLocaleDateString()}`
                : 'Submit business details for lender verification'}
            </p>
          </div>
        </div>
      </div>

      {/* Verification Form */}
      <div className="card">
        <div className="card-header-row">
          <div>
            <h3 className="card-title">Submit Business &amp; Identity Details</h3>
            <p className="muted-text">
              All fields are required for lender verification.
            </p>
          </div>
        </div>

        <form className="verification-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label className="span-2">
              Registered Business Name
              <input
                type="text"
                placeholder="e.g. Kofi & Sons Artisanal Roastery Ltd."
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                required
              />
            </label>

            <label className="span-2">
              Business Registration Number (RGD / ORC)
              <input
                type="text"
                placeholder="e.g. CS123452023"
                value={form.registrationNumber}
                onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
                required
              />
            </label>

            <label className="span-2">
              Business Address
              <input
                type="text"
                placeholder="e.g. Plot 14 Spintex Road, East Airport"
                value={form.businessAddress}
                onChange={(e) => setForm({ ...form, businessAddress: e.target.value })}
                required
              />
            </label>

            <label>
              Ghana Card Number
              <input
                type="text"
                placeholder="GHA-123456789-0"
                value={form.ghanaCardNumber}
                onChange={(e) => setForm({ ...form, ghanaCardNumber: e.target.value })}
                required
              />
            </label>

            <label>
              Business Phone Line
              <input
                type="tel"
                placeholder="e.g. +233 30 123 4567"
                value={form.businessPhone}
                onChange={(e) => setForm({ ...form, businessPhone: e.target.value })}
                required
              />
            </label>

            <label>
              Owner's Phone Number
              <input
                type="tel"
                placeholder="e.g. +233 24 123 4567"
                value={form.ownerPhone}
                onChange={(e) => setForm({ ...form, ownerPhone: e.target.value })}
                required
              />
            </label>

            <label>
              City / Region
              <input
                type="text"
                placeholder="e.g. Accra, Greater Accra"
                value={form.cityRegion}
                onChange={(e) => setForm({ ...form, cityRegion: e.target.value })}
                required
              />
            </label>
          </div>

          <div className="form-actions">
            <span className="muted-text">
              Ghana Card format: <code>GHA-123456789-0</code>
            </span>
            <button type="submit" className="btn btn-green btn-sm" disabled={busy}>
              {busy ? 'Verifying...' : 'Verify & Save Business Details'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}