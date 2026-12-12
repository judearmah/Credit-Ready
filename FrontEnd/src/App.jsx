import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  ArrowLeftRight,
  PieChart,
  FileDown,
  ShieldCheck,
  Store,
  LogOut,
  Menu,
  X,
  User,
  Settings,
  ChevronDown,
} from 'lucide-react';
import { api, getAuthToken, setAuthToken, formatCurrency } from './api';
import LandingPage from './components/LandingPage';
import AuthPage from './components/AuthPage';
import OverviewTab from './components/OverviewTab';
import RecordsTab from './components/RecordsTab';

import AnalysisTab from './components/AnalysisTab';
import VerificationTab from './components/VerificationTab';
import AdminPage from './components/AdminPage';
import SettingsTab from './components/SettingsTab';
import ProfileTab from './components/ProfileTab';

const NAV_GROUPS = [
  {
    group: 'MAIN',
    items: [
      { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
      { id: 'records', label: 'Financial Records', Icon: ArrowLeftRight },
      { id: 'analysis', label: 'Health Analysis', Icon: PieChart },
    ],
  },

  {
    group: 'PROFILE & EXPORT',
    items: [
      { id: 'verification', label: 'Business Verification', Icon: ShieldCheck },
      { id: 'profile', label: 'Financial Profile', Icon: FileDown },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

export default function App() {
  const [view, setView] = useState(() => (getAuthToken() ? 'dashboard' : 'landing'));
  const [authMode, setAuthMode] = useState('login');
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getAuthToken()));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [authError, setAuthError] = useState('');
  const [toast, setToast] = useState('');

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 3400);
  }

  useEffect(() => {
    if (!getAuthToken()) return;
    let cancelled = false;
    api
      .getDashboard()
      .then((data) => {
        if (!cancelled) {
          setDashboard(data);
          if (data?.user?.role === 'admin') {
            setActiveTab('admin');
          }
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          if (err.status === 401) {
            setAuthToken('');
            setDashboard(null);
            setView('landing');
          } else {
            setError(err.message || 'Unable to load workspace.');
          }
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function loadDashboardAfterAuth() {
    setLoading(true);
    try {
      const data = await api.getDashboard();
      setDashboard(data);
      setError('');
      setView('dashboard');
      setActiveTab(data?.user?.role === 'admin' ? 'admin' : 'overview');
    } catch (err) {
      setError(err.message || 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(credentials) {
    try {
      setBusy(true);
      setAuthError('');
      const res = await api.login(credentials);
      setAuthToken(res.token);
      await loadDashboardAfterAuth();
      showToast(`Welcome back, ${res.user.name}`);
    } catch (err) {
      setAuthError(err.message || 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRegister(payload) {
    try {
      setBusy(true);
      setAuthError('');
      const res = await api.register(payload);
      setAuthToken(res.token);
      await loadDashboardAfterAuth();
      showToast(`Workspace created for ${res.user.businessName}`);
    } catch (err) {
      setAuthError(err.message || 'Registration failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDemoLogin() {
    try {
      setBusy(true);
      const res = await api.login({
        email: 'demo@creditready.io',
        password: 'DemoPass123!',
      });
      setAuthToken(res.token);
      await loadDashboardAfterAuth();
      showToast('Welcome to the demo workspace');
    } catch (err) {
      showToast(err.message || 'Demo login failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    try {
      await api.logout();
    } catch {
      // ignore logout error if token already expired
    }
    setAuthToken('');
    setDashboard(null);
    setView('landing');
    showToast('Signed out');
  }

  async function runAction(fn, successMessage) {
    try {
      setBusy(true);
      setError('');
      const next = await fn();
      if (next && next.dashboard) {
        setDashboard(next.dashboard);
      } else if (next && next.creditReadiness) {
        setDashboard(next);
      }
      if (successMessage) showToast(successMessage);
      return next;
    } catch (err) {
      if (err.status === 401) {
        setAuthToken('');
        setDashboard(null);
        setView('auth');
        setAuthError('Session expired. Please sign in again.');
      } else {
        setError(err.message || 'Action failed');
      }
      return null;
    } finally {
      setBusy(false);
    }
  }

  if (view === 'landing') {
    return (
      <LandingPage
        isAuthenticated={Boolean(getAuthToken() && dashboard)}
        onOpenAuth={(mode) => {
          setAuthMode(mode);
          setAuthError('');
          setView('auth');
        }}
        onOpenDashboard={() => setView('dashboard')}
        onDemoLogin={handleDemoLogin}
        demoBusy={busy}
      />
    );
  }

  if (view === 'auth') {
    return (
      <AuthPage
        initialMode={authMode}
        busy={busy}
        error={authError}
        onLogin={handleLogin}
        onRegister={handleRegister}
        onBackHome={() => setView('landing')}
      />
    );
  }

  const userName = dashboard?.user?.name || dashboard?.profile?.businessName || 'Founder';
  const isAdmin = dashboard?.user?.role === 'admin';
  const isCollapsed = sidebarCollapsed && !sidebarHovered;

  const visibleNavGroups = isAdmin
    ? [
        {
          group: 'ADMINISTRATION',
          items: [{ id: 'admin', label: 'Admin Verification', Icon: ShieldCheck }],
        },
        ...NAV_GROUPS,
      ]
    : NAV_GROUPS;

  function selectTab(tabId) {
    setActiveTab(tabId);
    setSidebarOpen(false);
    setProfileMenuOpen(false);
  }

  return (
    <div className={`app-shell ${isCollapsed ? 'app-shell-collapsed' : ''}`}>
      {sidebarOpen && (
        <div
          className="sidebar-backdrop no-print"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar no-print ${sidebarOpen ? 'sidebar-open' : ''} ${
          isCollapsed ? 'sidebar-collapsed' : ''
        }`}
        onMouseEnter={() => setSidebarHovered(true)}
        onMouseLeave={() => setSidebarHovered(false)}
      >
        <div className="sidebar-header-row">
          <div className="brand" style={{ cursor: 'pointer' }} onClick={() => setView('landing')}>
            <div className="brand-mark">CR</div>
            <div className="brand-text">
              <div className="brand-name-dark">CreditReady</div>
              <div className="brand-sub-dark">SME Credit Platform</div>
            </div>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={16} />
          </button>
        </div>

        <div className="sidebar-sections">
          {visibleNavGroups.map((grp) => (
            <div key={grp.group} className="nav-group">
              <div className="nav-group-title">{grp.group}</div>
              <div className="nav-list">
                {grp.items.map((item) => {
                  const active = activeTab === item.id;
                  const Icon = item.Icon;
                  return (
                    <button
                      key={item.id}
                      title={item.label}
                      className={`nav-btn ${active ? 'nav-btn-active' : ''}`}
                      onClick={() => selectTab(item.id)}
                    >
                      <span className="nav-icon-badge">
                        <Icon size={15} strokeWidth={2} />
                      </span>
                      <span className="nav-label">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar no-print">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-toggle"
              aria-label="Open navigation menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={18} />
            </button>

            <div className="topbar-user">
              <div className="avatar-wrap">
                <div className="topbar-avatar-icon" aria-label="Business store profile">
                  <Store size={20} strokeWidth={2} />
                </div>
                <span className="avatar-online-dot" />
              </div>
              <div>
                <h1 className="page-title">
                  {activeTab === 'overview'
                    ? `Welcome, ${userName.split(' ')[0]} 👋`
                    : activeTab === 'admin'
                    ? 'Admin Verification Console'
                    : activeTab === 'settings'
                    ? 'Settings'
                    : ALL_NAV_ITEMS.find((n) => n.id === activeTab)?.label}
                </h1>
                <p className="page-subtitle">
                  {dashboard
                    ? `${dashboard.profile.businessName} • Credit-readiness overview`
                    : 'Here is your credit-readiness & financial overview'}
                </p>
              </div>
            </div>
          </div>

          <div className="topbar-actions">
            {dashboard && (
              <>
                <div className="profile-dropdown-anchor">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm topbar-nav-btn"
                    title="Business & Personal Details"
                    aria-expanded={profileMenuOpen}
                    onClick={() => setProfileMenuOpen((v) => !v)}
                  >
                    <User size={15} />
                    <span>Profile</span>
                    <ChevronDown size={14} />
                  </button>

                  {profileMenuOpen && (
                    <div className="profile-dropdown-menu">
                      <div className="profile-dd-head">
                        <div className="topbar-avatar-icon" style={{ width: 38, height: 38 }}>
                          <Store size={17} />
                        </div>
                        <div className="profile-dd-identity">
                          <strong>{dashboard.user?.name || 'Business Owner'}</strong>
                          <span>{dashboard.user?.email}</span>
                        </div>
                      </div>

                      <div className="profile-dd-details">
                        <div>
                          <span>Business</span>
                          <strong>{dashboard.profile.businessName}</strong>
                        </div>
                        <div>
                          <span>Industry</span>
                          <strong>{dashboard.profile.industry}</strong>
                        </div>
                        <div>
                          <span>Reg. No.</span>
                          <strong>{dashboard.profile.registrationNumber}</strong>
                        </div>
                        <div>
                          <span>CreditReady Score</span>
                          <strong className="text-emerald">
                            {dashboard.creditReadiness.score}/100 ({dashboard.creditReadiness.tier})
                          </strong>
                        </div>
                        <div>
                          <span>Target Loan</span>
                          <strong>
                            {formatCurrency(
                              dashboard.profile.targetLoanAmount,
                              dashboard.profile.currency
                            )}
                          </strong>
                        </div>
                        <div>
                          <span>Verification</span>
                          <span
                            className={`badge ${
                              dashboard.profile.verificationStatus === 'verified'
                                ? 'badge-emerald'
                                : dashboard.profile.verificationStatus === 'pending'
                                ? 'badge-amber'
                                : 'badge-rose'
                            }`}
                          >
                            {dashboard.profile.verificationStatus || 'unverified'}
                          </span>
                        </div>
                      </div>

                      <div className="profile-dd-actions">
                        <button
                          type="button"
                          className="btn btn-green btn-sm full-width"
                          onClick={() => selectTab('profile')}
                        >
                          Financial Profile &amp; Export
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm full-width"
                          onClick={() => selectTab('verification')}
                        >
                          Business Verification
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm topbar-nav-btn"
                  title="Website & Account Settings"
                  onClick={() => selectTab('settings')}
                >
                  <Settings size={15} />
                  <span>Settings</span>
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm topbar-nav-btn"
                  title="Log out"
                  onClick={handleLogout}
                >
                  <LogOut size={15} />
                  <span>Logout</span>
                </button>
              </>
            )}
          </div>
        </header>

        {toast && <div className="toast no-print">{toast}</div>}
        {error && (
          <div className="error-banner no-print">
            <span>{error}</span>
            <button className="btn btn-secondary btn-sm" onClick={loadDashboardAfterAuth}>
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="card loading-card">Loading CreditReady workspace...</div>
        ) : !dashboard ? null : (
          <>
            {activeTab === 'admin' && isAdmin && (
              <AdminPage onNotify={showToast} />
            )}
            {activeTab === 'overview' && (
              <OverviewTab dashboard={dashboard} onNavigate={setActiveTab} />
            )}
            {activeTab === 'records' && (
              <RecordsTab
                dashboard={dashboard}
                busy={busy}
                onAddRecord={(rec) =>
                  runAction(() => api.createRecord(rec), 'Financial record added')
                }
                onUpdateRecord={(id, rec) =>
                  runAction(() => api.updateRecord(id, rec), 'Financial record updated')
                }
                onDeleteRecord={(id) =>
                  runAction(() => api.deleteRecord(id), 'Record removed')
                }
              />
            )}

            {activeTab === 'analysis' && <AnalysisTab dashboard={dashboard} />}
            {activeTab === 'verification' && (
              <VerificationTab
                dashboard={dashboard}
                busy={busy}
                onSubmitVerification={(payload) =>
                  runAction(
                    () => api.submitVerification(payload),
                    'Business verification details saved'
                  )
                }
                onUploadVerificationDocument={(payload) =>
                  runAction(
                    () => api.uploadVerificationDocument(payload),
                    'Document uploaded for verification'
                  )
                }
                onDeleteVerificationDocument={(id) =>
                  runAction(
                    () => api.deleteVerificationDocument(id),
                    'Document removed'
                  )
                }
              />
            )}
            {activeTab === 'settings' && (
              <SettingsTab
                dashboard={dashboard}
                busy={busy}
                sidebarCollapsed={sidebarCollapsed}
                onToggleSidebarCollapsed={(val) => {
                  setSidebarCollapsed(val);
                  setSidebarHovered(false);
                }}
                onUpdateAccount={async (payload) => {
                  const res = await runAction(
                    () => api.updateAccount(payload),
                    'Account details updated'
                  );
                  if (res?.user) {
                    const refreshed = await api.getDashboard();
                    setDashboard(refreshed);
                  }
                }}
                onUpdateProfile={(p) =>
                  runAction(() => api.updateProfile(p), 'Preferences saved')
                }
                onChangePassword={async (payload) => {
                  const res = await runAction(
                    () => api.changePassword(payload),
                    'Password updated successfully'
                  );
                  return Boolean(res?.ok);
                }}
              />
            )}
            {activeTab === 'profile' && (
              <ProfileTab
                dashboard={dashboard}
                busy={busy}
                onUpdateProfile={(p) =>
                  runAction(() => api.updateProfile(p), 'Business profile updated')
                }
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
