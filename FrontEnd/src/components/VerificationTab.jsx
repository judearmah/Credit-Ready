import { useRef, useState } from 'react';
import {
  ShieldCheck,
  Upload,
  Eye,
  Trash2,
  FileText,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';

const REQUIRED_DOCS = [
  {
    category: 'Business Registration Certificate',
    label: 'Business Registration Certificate',
    hint: 'Clear picture of your RGD / ORC registration certificate',
  },
  {
    category: '6-Month Bank Statement',
    label: '6-Month Bank Statement',
    hint: 'Pictures of your bank statement covering the last 6 months',
  },
  {
    category: 'Tax Return',
    label: 'Tax Return',
    hint: 'Clear picture of your latest tax return / clearance',
  },
];

const MAX_FILE_BYTES = 5 * 1024 * 1024;

function docStatusBadge(doc) {
  if (!doc) return null;
  if (doc.status === 'verified') return <span className="badge badge-emerald">Verified</span>;
  if (doc.status === 'rejected') return <span className="badge badge-rose">Rejected</span>;
  return <span className="badge badge-amber">Pending Review</span>;
}

export default function VerificationTab({
  dashboard,
  onSubmitVerification,
  onUploadVerificationDocument,
  onDeleteVerificationDocument,
  busy,
}) {
  const { profile, documents = [] } = dashboard;
  const status = profile.verificationStatus || 'unverified';

  const [panel, setPanel] = useState('details');
  const [docError, setDocError] = useState('');
  const fileRefs = useRef({});

  const [form, setForm] = useState({
    businessName: profile.businessName || '',
    registrationNumber: profile.registrationNumber === 'PENDING' ? '' : profile.registrationNumber || '',
    businessAddress: profile.businessAddress || '',
    ghanaCardNumber: profile.ghanaCardNumber || '',
    businessPhone: profile.businessPhone || '',
    ownerPhone: profile.ownerPhone || '',
    cityRegion: profile.cityRegion || '',
  });

  const docFor = (category) => documents.find((d) => d.docCategory === category);
  const uploadedCount = REQUIRED_DOCS.filter((r) => docFor(r.category)).length;

  async function handleSubmit(e) {
    e.preventDefault();
    await onSubmitVerification(form);
  }

  function handleFile(category, e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setDocError('');

    if (file.size > MAX_FILE_BYTES) {
      setDocError('That picture is too large. Please upload an image under 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      onUploadVerificationDocument({
        docCategory: category,
        fileName: file.name,
        fileType: file.type || 'image/jpeg',
        fileSize: file.size,
        content: reader.result,
      });
    };
    reader.onerror = () => setDocError('Could not read that file. Please try again.');
    reader.readAsDataURL(file);
  }

  function handleRemove(doc) {
    if (window.confirm(`Remove "${doc.fileName}"? You can upload a new picture afterwards.`)) {
      onDeleteVerificationDocument(doc.id);
    }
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
                : 'Submit business details and supporting pictures for lender verification'}
            </p>
          </div>
        </div>
      </div>

      {/* Panel Tabs */}
      <div className="pill-group verification-panel-tabs">
        <button
          type="button"
          className={`pill ${panel === 'details' ? 'pill-active' : ''}`}
          onClick={() => setPanel('details')}
        >
          Business Details
        </button>
        <button
          type="button"
          className={`pill ${panel === 'documents' ? 'pill-active' : ''}`}
          onClick={() => setPanel('documents')}
        >
          Supporting Documents ({uploadedCount}/3)
        </button>
      </div>

      {panel === 'details' && (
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
              <button type="submit" className="btn btn-green btn-sm" disabled={busy}>
                {busy ? 'Verifying...' : 'Verify & Save Business Details'}
              </button>
            </div>
          </form>
        </div>
      )}

      {panel === 'documents' && (
        <div className="card">
          <div className="card-header-row">
            <div>
              <h3 className="card-title">Supporting Document Pictures</h3>
              <p className="muted-text">
                Upload clear pictures of your registration certificate, 6-month bank
                statement, and tax return. Our verification team reviews each picture
                on the admin desk — status updates appear here automatically.
              </p>
            </div>
          </div>

          {docError && (
            <div className="error-banner">
              <span>
                <AlertCircle size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />
                {docError}
              </span>
            </div>
          )}

          <div className="doc-slots-grid">
            {REQUIRED_DOCS.map((req) => {
              const doc = docFor(req.category);
              const isImage = doc?.content && (doc.fileType || '').startsWith('image/');
              return (
                <div key={req.category} className="doc-slot">
                  <div className="doc-slot-head">
                    <h4 className="doc-slot-title">{req.label}</h4>
                    {docStatusBadge(doc)}
                  </div>

                  <input
                    ref={(el) => {
                      fileRefs.current[req.category] = el;
                    }}
                    type="file"
                    accept="image/*,.pdf"
                    style={{ display: 'none' }}
                    onChange={(e) => handleFile(req.category, e)}
                  />

                  {doc ? (
                    <>
                      {isImage ? (
                        <a href={doc.content} target="_blank" rel="noreferrer" title="View full picture">
                          <img className="doc-thumb" src={doc.content} alt={req.label} />
                        </a>
                      ) : (
                        <div className="doc-file-icon">
                          <FileText size={36} />
                          <span>Document uploaded</span>
                        </div>
                      )}
                      <div className="doc-slot-meta">
                        <span className="doc-slot-filename" title={doc.fileName}>
                          {doc.fileName}
                        </span>
                        <span className="muted-text">
                          {Math.max(1, Math.round((doc.fileSize || 0) / 1024))} KB •{' '}
                          {doc.uploadedAt
                            ? new Date(doc.uploadedAt).toLocaleDateString()
                            : ''}
                        </span>
                      </div>
                      <div className="btn-row">
                        {doc.content && (
                          <a
                            className="btn btn-secondary btn-sm"
                            href={doc.content}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <Eye size={13} /> View
                          </a>
                        )}
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={busy}
                          onClick={() => fileRefs.current[req.category]?.click()}
                        >
                          <RefreshCw size={13} /> Replace
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={busy}
                          onClick={() => handleRemove(doc)}
                        >
                          <Trash2 size={13} /> Remove
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="doc-slot-empty">
                      <Upload size={22} />
                      <p className="muted-text">{req.hint}</p>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={busy}
                        onClick={() => fileRefs.current[req.category]?.click()}
                      >
                        <Upload size={13} /> Upload Picture
                      </button>
                      <span className="muted-text" style={{ fontSize: '0.78rem' }}>
                        Photo or PDF, max 5MB
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}