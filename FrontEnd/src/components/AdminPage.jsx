import { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Search,
  Trash2,
  Eye,
  FileText,
} from 'lucide-react';
import { api, formatCurrency } from '../api';

export default function AdminPage({ onNotify }) {
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [notesMap, setNotesMap] = useState({});
  const [docsByBiz, setDocsByBiz] = useState({});
  const [docsOpen, setDocsOpen] = useState({});

  async function fetchBusinesses() {
    try {
      setLoading(true);
      setError('');
      const data = await api.adminGetBusinesses();
      setBusinesses(data);
    } catch (err) {
      setError(err.message || 'Failed to load businesses for review.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    api
      .adminGetBusinesses()
      .then((data) => {
        if (!cancelled) {
          setBusinesses(data);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Failed to load businesses for review.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const counts = useMemo(() => {
    return {
      total: businesses.length,
      pending: businesses.filter((b) => b.verificationStatus === 'pending').length,
      verified: businesses.filter((b) => b.verificationStatus === 'verified').length,
      rejected: businesses.filter((b) => b.verificationStatus === 'rejected').length,
    };
  }, [businesses]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return businesses.filter((b) => {
      if (statusFilter !== 'all' && b.verificationStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        (b.businessName || '').toLowerCase().includes(q) ||
        (b.registrationNumber || '').toLowerCase().includes(q) ||
        (b.ghanaCardNumber || '').toLowerCase().includes(q) ||
        (b.tinNumber || '').toLowerCase().includes(q) ||
        (b.owner?.name || '').toLowerCase().includes(q) ||
        (b.owner?.email || '').toLowerCase().includes(q)
      );
    });
  }, [businesses, statusFilter, search]);

  async function handleReview(profileId, nextStatus) {
    try {
      setBusyId(profileId);
      setError('');
      const notes =
        notesMap[profileId] !== undefined
          ? notesMap[profileId]
          : nextStatus === 'verified'
          ? 'All registration, TIN, and Ghana Card details verified.'
          : 'Verification rejected. Please check submitted details.';

      await api.adminReviewBusiness(profileId, { status: nextStatus, notes });
      await fetchBusinesses();
      if (onNotify) {
        onNotify(
          nextStatus === 'verified'
            ? 'Business approved and marked Verified'
            : 'Business verification marked Rejected'
        );
      }
    } catch (err) {
      setError(err.message || 'Review action failed.');
    } finally {
      setBusyId('');
    }
  }

  async function handleDelete(biz) {
    const confirmed = window.confirm(
      `Delete account for "${biz.businessName}"?\n\nThis will permanently delete the user account, business profile, all financial records, and documents. This action cannot be undone.`
    );
    if (!confirmed) return;

    try {
      setBusyId(biz.id);
      setError('');
      await api.adminDeleteBusiness(biz.id);
      await fetchBusinesses();
      if (onNotify) {
        onNotify(`Account deleted for ${biz.businessName}`);
      }
    } catch (err) {
      setError(err.message || 'Failed to delete account.');
    } finally {
      setBusyId('');
    }
  }

  async function loadDocs(profileId) {
    try {
      setBusyId(`docs:${profileId}`);
      setError('');
      const docs = await api.adminGetBusinessDocuments(profileId);
      setDocsByBiz((prev) => ({ ...prev, [profileId]: docs }));
    } catch (err) {
      setError(err.message || 'Failed to load documents.');
    } finally {
      setBusyId('');
    }
  }

  async function handleDocReview(profileId, doc, status) {
    try {
      setBusyId(`doc:${doc.id}`);
      setError('');
      await api.adminReviewDocument(doc.id, { status });
      await loadDocs(profileId);
      if (onNotify) {
        onNotify(
          status === 'verified'
            ? `${doc.docCategory} marked Verified`
            : `${doc.docCategory} marked Rejected`
        );
      }
    } catch (err) {
      setError(err.message || 'Document review failed.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="tab-stack">
      {/* Admin KPIs */}
      <div className="template-kpi-grid">
        <div className="hero-dark-card">
          <div className="hero-dark-top">
            <span>Admin Verification Desk</span>
            <ShieldCheck size={16} color="#86efac" />
          </div>
          <div className="hero-dark-amount">{counts.pending} Pending</div>
          <div className="hero-dark-footer">
            <span className="trend-pill-dark">{counts.total} total SMEs</span>
            <span className="muted-on-dark">awaiting review</span>
          </div>
        </div>

        <div className="kpi-white-card">
          <div className="kpi-icon-row">
            <span className="kpi-dot-badge kpi-dot-green">
              <CheckCircle2 size={13} />
            </span>
            <span className="kpi-white-label">Verified SMEs</span>
          </div>
          <strong className="kpi-white-val">{counts.verified}</strong>
          <span className="muted-text">Approved for lenders</span>
        </div>

        <div className="kpi-white-card">
          <div className="kpi-icon-row">
            <span className="kpi-dot-badge kpi-dot-amber">
              <Clock size={13} />
            </span>
            <span className="kpi-white-label">Pending Review</span>
          </div>
          <strong className="kpi-white-val">{counts.pending}</strong>
          <span className="muted-text">Submitted KYB/KYC</span>
        </div>

        <div className="kpi-white-card">
          <div className="kpi-icon-row">
            <span className="kpi-dot-badge kpi-dot-rose">
              <XCircle size={13} />
            </span>
            <span className="kpi-white-label">Rejected</span>
          </div>
          <strong className="kpi-white-val">{counts.rejected}</strong>
          <span className="muted-text">Requires correction</span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="card">
        <div className="card-header-row wrap-gap">
          <div>
            <h2 className="card-title">SME Verification Queue</h2>
            <p className="muted-text">
              Inspect Business Registration (RGD), Ghana Card, GRA TIN, and approve or reject businesses.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={fetchBusinesses}
            disabled={loading}
          >
            <RefreshCw size={13} /> Refresh
          </button>
        </div>

        <div className="filter-bar">
          <div className="admin-search-box">
            <Search size={14} className="search-icon" />
            <input
              type="search"
              placeholder="Search business, RGD no., Ghana Card, TIN, or owner..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="pill-group">
            {['all', 'pending', 'verified', 'rejected', 'unverified'].map((st) => (
              <button
                key={st}
                type="button"
                className={`pill ${statusFilter === st ? 'pill-active' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st.charAt(0).toUpperCase() + st.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {error && <div className="error-banner">{error}</div>}

        {loading ? (
          <p className="muted-text">Loading SME verification queue...</p>
        ) : filtered.length === 0 ? (
          <p className="muted-text">No businesses match this filter.</p>
        ) : (
          <div className="admin-cards-list">
            {filtered.map((biz) => {
              const checks = biz.verificationChecks || {};
              const st = biz.verificationStatus || 'unverified';
              const badgeClass =
                st === 'verified'
                  ? 'badge-emerald'
                  : st === 'pending'
                  ? 'badge-amber'
                  : 'badge-rose';

              return (
                <div key={biz.id} className="admin-biz-card">
                  <div className="admin-biz-head">
                    <div>
                      <div className="verification-title-row">
                        <h3>{biz.businessName}</h3>
                        <span className={`badge ${badgeClass}`}>{st.toUpperCase()}</span>
                      </div>
                      <span className="muted-text">
                        Owner: {biz.owner?.name} ({biz.owner?.email}) • Score:{' '}
                        <strong>{biz.stats?.creditScore ?? 0}/100</strong> • Revenue:{' '}
                        <strong>{formatCurrency(biz.stats?.totalRevenue || 0, biz.currency)}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="admin-details-grid">
                    <div>
                      <span>RGD / Reg No.</span>
                      <strong>{biz.registrationNumber || '—'}</strong>
                      <small className={checks.registrationValid ? 'text-emerald' : 'text-amber'}>
                        {checks.registrationValid ? '✓ Format valid' : '○ Needs check'}
                      </small>
                    </div>
                    <div>
                      <span>Ghana Card PIN</span>
                      <strong>{biz.ghanaCardNumber || '—'}</strong>
                      <small className={checks.ghanaCardValid ? 'text-emerald' : 'text-amber'}>
                        {checks.ghanaCardValid ? '✓ Format valid' : '○ Needs GHA-9-1'}
                      </small>
                    </div>
                    <div>
                      <span>GRA TIN</span>
                      <strong>{biz.tinNumber || '—'}</strong>
                      <small className={checks.tinValid ? 'text-emerald' : 'text-amber'}>
                        {checks.tinValid ? '✓ Format valid' : '○ Needs check'}
                      </small>
                    </div>
                    <div>
                      <span>Director &amp; Address</span>
                      <strong>{biz.directorFullName || '—'}</strong>
                      <small className="muted-text">
                        {biz.digitalAddress || biz.businessAddress || 'No address'}
                      </small>
                    </div>
                    <div>
                      <span>Primary Bank</span>
                      <strong>
                        {biz.bankName
                          ? `${biz.bankName} (•••• ${biz.bankAccountLast4 || '----'})`
                          : '—'}
                      </strong>
                      <small className="muted-text">{biz.directorPhone || 'No phone'}</small>
                    </div>
                  </div>

                  <div className="admin-review-bar">
                    <input
                      type="text"
                      className="search-input"
                      placeholder="Add admin review note (optional)..."
                      value={
                        notesMap[biz.id] !== undefined
                          ? notesMap[biz.id]
                          : biz.verificationNotes || ''
                      }
                      onChange={(e) =>
                        setNotesMap((prev) => ({ ...prev, [biz.id]: e.target.value }))
                      }
                    />
                    <div className="btn-row">
                      <button
                        type="button"
                        className="btn btn-green btn-sm"
                        disabled={busyId === biz.id}
                        onClick={() => handleReview(biz.id, 'verified')}
                      >
                        <CheckCircle2 size={14} /> Approve
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={busyId === biz.id}
                        onClick={() => handleReview(biz.id, 'rejected')}
                      >
                        <XCircle size={14} /> Reject
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={busyId === biz.id}
                        onClick={() => handleDelete(biz)}
                      >
                        <Trash2 size={14} /> Delete Account
                      </button>
                    </div>
                  </div>

                  <div className="admin-docs-section">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        const open = !docsOpen[biz.id];
                        setDocsOpen((prev) => ({ ...prev, [biz.id]: open }));
                        if (open && !docsByBiz[biz.id]) loadDocs(biz.id);
                      }}
                    >
                      <Eye size={13} /> Verification Documents
                      {docsByBiz[biz.id] ? ` (${docsByBiz[biz.id].length})` : ''}
                    </button>

                    {docsOpen[biz.id] && (
                      <div className="admin-docs-wrap">
                        {busyId === `docs:${biz.id}` ? (
                          <p className="muted-text">Loading documents...</p>
                        ) : !docsByBiz[biz.id]?.length ? (
                          <p className="muted-text">No documents uploaded yet.</p>
                        ) : (
                          <div className="admin-docs-grid">
                            {docsByBiz[biz.id].map((doc) => {
                              const isImage = doc.content && (doc.fileType || '').startsWith('image/');
                              return (
                                <div key={doc.id} className="admin-doc-card">
                                  {isImage ? (
                                    <a href={doc.content} target="_blank" rel="noreferrer" title="View full picture">
                                      <img className="admin-doc-thumb" src={doc.content} alt={doc.docCategory} />
                                    </a>
                                  ) : (
                                    <div className="admin-doc-fileicon">
                                      <FileText size={28} />
                                    </div>
                                  )}
                                  <div className="admin-doc-meta">
                                    <strong>{doc.docCategory}</strong>
                                    <span className="muted-text" title={doc.fileName}>
                                      {doc.fileName}
                                    </span>
                                    <span className="muted-text">
                                      {doc.uploadedAt
                                        ? new Date(doc.uploadedAt).toLocaleDateString()
                                        : ''}
                                    </span>
                                  </div>
                                  <span
                                    className={`badge ${
                                      doc.status === 'verified'
                                        ? 'badge-emerald'
                                        : doc.status === 'rejected'
                                        ? 'badge-rose'
                                        : 'badge-amber'
                                    }`}
                                  >
                                    {doc.status === 'verified'
                                      ? 'VERIFIED'
                                      : doc.status === 'rejected'
                                      ? 'REJECTED'
                                      : 'PENDING'}
                                  </span>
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
                                      className="btn btn-green btn-sm"
                                      disabled={busyId === `doc:${doc.id}`}
                                      onClick={() => handleDocReview(biz.id, doc, 'verified')}
                                    >
                                      <CheckCircle2 size={13} /> Verify
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-secondary btn-sm"
                                      disabled={busyId === `doc:${doc.id}`}
                                      onClick={() => handleDocReview(biz.id, doc, 'rejected')}
                                    >
                                      <XCircle size={13} /> Reject
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
