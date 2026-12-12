import { useState } from 'react';
import PasswordInput from './PasswordInput';

export default function AuthPage({
  initialMode = 'login',
  onLogin,
  onRegister,
  onBackHome,
  busy,
  error,
}) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (mode === 'login') {
      await onLogin({ email, password });
    } else {
      await onRegister({ name, businessName, email, password });
    }
  }

  return (
    <div className="auth-split-page">
      <div className="auth-split-left">
        <div className="auth-topbar">
          <button className="btn btn-secondary btn-sm" onClick={onBackHome}>
            ← Back to Home
          </button>
        </div>

        <div className="auth-card">
          <div className="auth-brand">
            <div className="brand-mark">CR</div>
            <div>
              <h2>{mode === 'login' ? 'Sign in to CreditReady' : 'Create your SME account'}</h2>
              <p className="muted-text">
                {mode === 'login'
                  ? 'Access your financial records, document extractions, and credit profile.'
                  : 'Start building a lender-ready financial profile for your business.'}
              </p>
            </div>
          </div>

          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${mode === 'login' ? 'auth-tab-active' : ''}`}
              onClick={() => setMode('login')}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`auth-tab ${mode === 'register' ? 'auth-tab-active' : ''}`}
              onClick={() => setMode('register')}
            >
              Create Account
            </button>
          </div>

          {error && <div className="auth-error">{error}</div>}

          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === 'register' && (
              <>
                <label>
                  Full Name
                  <input
                    type="text"
                    placeholder="e.g. Ama Boateng"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </label>
                <label>
                  Business Name
                  <input
                    type="text"
                    placeholder="e.g. Boateng Fresh Foods Ltd."
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    required
                  />
                </label>
              </>
            )}

            <label>
              Email Address
              <input
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>

            <label>
              Password
              <PasswordInput
                placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
            </label>

            <button type="submit" className="btn btn-green btn-lg full-width" disabled={busy}>
              {busy
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Account & Open Workspace'}
            </button>
          </form>
        </div>
      </div>

      <div className="auth-split-right">
        <div className="auth-showcase-card">
          <img
            src="/images/sme-garment-workshop.jpg"
            alt="African garment and tailoring workshop team collaborating"
          />
          <div className="auth-showcase-caption">
            <span className="badge badge-emerald">Lender-Ready Profiles</span>
            <h3>Built for African SMEs seeking fair credit</h3>
            <p>
              Organize daily sales, verify bank statements, and export a standardized
              credit-readiness report in minutes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
