import { useState } from 'react';
import { User, Globe, Lock, SlidersHorizontal } from 'lucide-react';
import PasswordInput from './PasswordInput';

export default function SettingsTab({
  dashboard,
  busy,
  sidebarCollapsed,
  onToggleSidebarCollapsed,
  onUpdateAccount,
  onUpdateProfile,
  onChangePassword,
}) {
  const { user, profile } = dashboard;

  const [accountForm, setAccountForm] = useState({
    name: user?.name || '',
    businessName: profile?.businessName || user?.businessName || '',
  });

  const [prefForm, setPrefForm] = useState({
    currency: profile?.currency || 'GHS',
    industry: profile?.industry || 'General Commerce',
    yearsInOperation: profile?.yearsInOperation ?? 1,
    employees: profile?.employees ?? 1,
    startingCashBalance: profile?.startingCashBalance ?? 0,
    targetLoanAmount: profile?.targetLoanAmount ?? 0,
    loanPurpose: profile?.loanPurpose || 'Working capital',
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordError, setPasswordError] = useState('');

  async function handleAccountSubmit(e) {
    e.preventDefault();
    await onUpdateAccount(accountForm);
  }

  async function handlePrefSubmit(e) {
    e.preventDefault();
    await onUpdateProfile({
      ...prefForm,
      yearsInOperation: Number(prefForm.yearsInOperation) || 0,
      employees: Number(prefForm.employees) || 0,
      startingCashBalance: Number(prefForm.startingCashBalance) || 0,
      targetLoanAmount: Number(prefForm.targetLoanAmount) || 0,
    });
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    setPasswordError('');
    if (passwordForm.newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }
    const ok = await onChangePassword({
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword,
    });
    if (ok) {
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    }
  }

  return (
    <div className="tab-stack">
      <div className="two-col-grid">
        {/* Account & Personal Details */}
        <div className="card">
          <div className="card-header-row">
            <div className="settings-head">
              <span className="nav-icon-badge">
                <User size={15} />
              </span>
              <div>
                <h2 className="card-title">Account &amp; Personal Details</h2>
                <p className="muted-text">Manage your owner name and primary business title.</p>
              </div>
            </div>
          </div>

          <form className="settings-form" onSubmit={handleAccountSubmit}>
            <label>
              Owner Full Name
              <input
                type="text"
                value={accountForm.name}
                onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                required
              />
            </label>
            <label>
              Email Address
              <input type="email" value={user?.email || ''} disabled />
            </label>
            <label>
              Business Name
              <input
                type="text"
                value={accountForm.businessName}
                onChange={(e) =>
                  setAccountForm({ ...accountForm, businessName: e.target.value })
                }
                required
              />
            </label>
            <div className="settings-actions">
              <span className="badge badge-emerald">
                Role: {user?.role === 'admin' ? 'Admin' : 'SME Owner'}
              </span>
              <button type="submit" className="btn btn-green btn-sm" disabled={busy}>
                Save Account
              </button>
            </div>
          </form>
        </div>

        {/* Security / Change Password */}
        <div className="card">
          <div className="card-header-row">
            <div className="settings-head">
              <span className="nav-icon-badge">
                <Lock size={15} />
              </span>
              <div>
                <h2 className="card-title">Security &amp; Password</h2>
                <p className="muted-text">Update your sign-in password.</p>
              </div>
            </div>
          </div>

          {passwordError && <div className="auth-error">{passwordError}</div>}

          <form className="settings-form" onSubmit={handlePasswordSubmit}>
            <label>
              Current Password
              <PasswordInput
                value={passwordForm.currentPassword}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                }
                required
                autoComplete="current-password"
              />
            </label>
            <label>
              New Password
              <PasswordInput
                placeholder="Minimum 6 characters"
                value={passwordForm.newPassword}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                }
                minLength={6}
                required
                autoComplete="new-password"
              />
            </label>
            <label>
              Confirm New Password
              <PasswordInput
                value={passwordForm.confirmPassword}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                }
                minLength={6}
                required
                autoComplete="new-password"
              />
            </label>
            <div className="settings-actions">
              <span className="muted-text">Protected with bcrypt hashing</span>
              <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                Update Password
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Business & Currency Preferences */}
      <div className="card">
        <div className="card-header-row">
          <div className="settings-head">
            <span className="nav-icon-badge">
              <Globe size={15} />
            </span>
            <div>
              <h3 className="card-title">Business &amp; Currency Preferences</h3>
              <p className="muted-text">
                Configure reporting currency, industry classification, and target credit facility.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handlePrefSubmit}>
          <div className="form-grid">
            <label>
              Reporting Currency
              <select
                value={prefForm.currency}
                onChange={(e) => setPrefForm({ ...prefForm, currency: e.target.value })}
              >
                <option value="USD">USD ($)</option>
                <option value="GHS">GHS (₵)</option>
                <option value="NGN">NGN (₦)</option>
                <option value="KES">KES (KSh)</option>
                <option value="ZAR">ZAR (R)</option>
              </select>
            </label>
            <label>
              Industry Sector
              <input
                type="text"
                value={prefForm.industry}
                onChange={(e) => setPrefForm({ ...prefForm, industry: e.target.value })}
              />
            </label>
            <label>
              Years in Operation
              <input
                type="number"
                step="0.5"
                min="0"
                value={prefForm.yearsInOperation}
                onChange={(e) =>
                  setPrefForm({ ...prefForm, yearsInOperation: e.target.value })
                }
              />
            </label>
            <label>
              Employees
              <input
                type="number"
                min="0"
                value={prefForm.employees}
                onChange={(e) => setPrefForm({ ...prefForm, employees: e.target.value })}
              />
            </label>
            <label>
              Starting Cash Balance
              <input
                type="number"
                value={prefForm.startingCashBalance}
                onChange={(e) =>
                  setPrefForm({ ...prefForm, startingCashBalance: e.target.value })
                }
              />
            </label>
            <label>
              Target Loan Amount
              <input
                type="number"
                min="0"
                value={prefForm.targetLoanAmount}
                onChange={(e) =>
                  setPrefForm({ ...prefForm, targetLoanAmount: e.target.value })
                }
              />
            </label>
            <label className="span-2">
              Loan Purpose
              <input
                type="text"
                value={prefForm.loanPurpose}
                onChange={(e) => setPrefForm({ ...prefForm, loanPurpose: e.target.value })}
              />
            </label>
          </div>
          <div className="form-actions">
            <span className="muted-text">Changes apply immediately across all analytics.</span>
            <button type="submit" className="btn btn-green btn-sm" disabled={busy}>
              Save Preferences
            </button>
          </div>
        </form>
      </div>

      {/* Workspace Appearance */}
      <div className="card">
        <div className="card-header-row">
          <div className="settings-head">
            <span className="nav-icon-badge">
              <SlidersHorizontal size={15} />
            </span>
            <div>
              <h3 className="card-title">Workspace Appearance</h3>
              <p className="muted-text">Customize sidebar behavior on desktop.</p>
            </div>
          </div>
        </div>
        <label className="checkbox-inline">
          <input
            type="checkbox"
            checked={sidebarCollapsed}
            onChange={(e) => onToggleSidebarCollapsed(e.target.checked)}
          />
          Auto-collapse sidebar into icon rail (expands automatically when hovered)
        </label>
      </div>
    </div>
  );
}
