import { useState } from 'react';
import { Menu, X } from 'lucide-react';

const SERVICES = [
  {
    tag: '01 • Ledger',
    title: 'Financial Records Management',
    desc: 'Organize revenues, COGS, payroll, rent, and debt service in a clean, searchable SME ledger with instant CSV export.',
  },
  {
    tag: '02 • Verification',
    title: 'Smart Document Uploads',
    desc: 'Upload bank statements, supplier invoices, tax clearances, and P&L statements in CSV, TXT, JSON, or PDF formats.',
  },
  {
    tag: '03 • Underwriting',
    title: 'Financial-Health Analysis',
    desc: 'Track net profit margins, Debt Service Coverage Ratio (DSCR), cash runway, revenue growth, and cash-flow volatility.',
  },
  {
    tag: '04 • Scoring',
    title: 'Credit-Readiness Insights',
    desc: 'Receive a transparent 0–100 CreditReady Score across 5 underwriting pillars with actionable recommendations and a lender checklist.',
  },
  {
    tag: '05 • Export',
    title: 'Downloadable Financial Profile',
    desc: 'Generate a standardized, print-ready PDF financial profile ready to share with banks and lenders.',
  },
];

const SME_SPOTLIGHTS = [
  {
    image: '/images/sme-supermarket-inventory.jpg',
    sector: 'Retail & Supermarket',
    name: 'Okafor Daily Mart',
    location: 'Lagos, Nigeria',
    score: '94 / 100 • Lender-Ready',
    quote:
      'Tracking daily shelf restocks and POS inflows turned our store into a bankable retail business.',
  },
  {
    image: '/images/sme-boutique-fashion.jpg',
    sector: 'Fashion & Apparel Boutique',
    name: 'Kente & Crown Boutique',
    location: 'Accra, Ghana',
    score: '92 / 100 • Lender-Ready',
    quote:
      'Organizing customer orders and supplier invoices helped us demonstrate steady seasonal margins.',
  },
  {
    image: '/images/sme-grocery-store.jpg',
    sector: 'Provision & Grocery Store',
    name: 'Adwoa Provision Mart',
    location: 'Kumasi, Ghana',
    score: '89 / 100 • Lender-Ready',
    quote:
      'Uploading daily stock purchases and sales gave our lender clear proof of reliable cash flow.',
  },
  {
    image: '/images/sme-produce-market.jpg',
    sector: 'Fresh Produce Trade',
    name: 'Nadia Fresh Market',
    location: 'Nairobi, Kenya',
    score: '86 / 100 • Lender-Ready',
    quote:
      'CreditReady helped us organize weekly farm purchases and export a clean financial profile.',
  },
  {
    image: '/images/sme-garment-workshop.jpg',
    sector: 'Garment & Tailoring',
    name: 'Eko Stitch & Loom',
    location: 'Accra, Ghana',
    score: '91 / 100 • Lender-Ready',
    quote:
      'Our workshop used the financial-health analysis to demonstrate strong margins for new sewing machines.',
  },
  {
    image: '/images/sme-market-snacks.jpg',
    sector: 'Food & Market Trade',
    name: 'Amina Artisanal Foods',
    location: 'Kano, Nigeria',
    score: '84 / 100 • Lender-Ready',
    quote:
      'Even high-volume daily market sales become clear, structured records ready for microfinance review.',
  },
];

const STEPS = [
  {
    num: '1',
    title: 'Record & Upload',
    desc: 'Connect your business profile, add financial records, and upload supporting bank statements or tax documents.',
  },
  {
    num: '2',
    title: 'Extract & Analyze',
    desc: 'CreditReady extracts transactions, verifies totals, and computes key lender ratios like DSCR and net operating margin.',
  },
  {
    num: '3',
    title: 'Download & Apply',
    desc: 'Review your CreditReady Score, resolve any gaps, and download a verified financial profile to present to lenders.',
  },
];

export default function LandingPage({ isAuthenticated, onOpenAuth, onOpenDashboard, onDemoLogin, demoBusy }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="landing-page">
      {/* Public Navbar */}
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <a href="#" className="brand-dark brand-link">
            <div className="brand-mark">CR</div>
            <div>
              <div className="brand-name-dark">CreditReady</div>
              <div className="brand-sub-dark">African SME Financial Readiness</div>
            </div>
          </a>

          <nav className="landing-links" aria-label="Landing navigation">
            <a href="#services" className="landing-nav-pill">Services</a>
            <a href="#smes" className="landing-nav-pill">African SMEs</a>
            <a href="#how-it-works" className="landing-nav-pill">How It Works</a>
          </nav>

          <div className="landing-nav-actions">
            {isAuthenticated ? (
              <>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={onDemoLogin}
                  disabled={demoBusy}
                >
                  {demoBusy ? 'Loading Demo...' : 'View Demo'}
                </button>
                <button className="btn btn-primary btn-sm" onClick={onOpenDashboard}>
                  Open Dashboard →
                </button>
              </>
            ) : (
              <>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={onDemoLogin}
                  disabled={demoBusy}
                >
                  {demoBusy ? 'Loading Demo...' : 'View Demo'}
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => onOpenAuth('login')}
                >
                  Sign In
                </button>
                <button
                  className="btn btn-green btn-sm"
                  onClick={() => onOpenAuth('register')}
                >
                  Get Started
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            className="mobile-menu-toggle"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="landing-mobile-drawer">
            <a href="#services" onClick={() => setMobileMenuOpen(false)}>Services</a>
            <a href="#smes" onClick={() => setMobileMenuOpen(false)}>African SMEs</a>
            <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>How It Works</a>
            <div className="landing-mobile-cta">
              {isAuthenticated ? (
                <button
                  className="btn btn-primary btn-sm full-width"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenDashboard();
                  }}
                >
                  Open Dashboard →
                </button>
              ) : (
                <>
                  <button
                    className="btn btn-secondary btn-sm full-width"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenAuth('login');
                    }}
                  >
                    Sign In
                  </button>
                  <button
                    className="btn btn-green btn-sm full-width"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenAuth('register');
                    }}
                  >
                    Get Started Free
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-inner">
          <div className="hero-copy">
            <span className="hero-pill">Built for African Small &amp; Growing Businesses</span>
            <h1>Turn scattered finances into a lender-ready credit profile.</h1>
            <p>
              Small businesses struggle to demonstrate their finances when applying for credit.
              CreditReady brings together your financial records, document uploads, automated
              extraction, health analysis, and a downloadable lender profile in one workspace.
            </p>
            <div className="hero-cta-row">
              <button
                className="btn btn-green btn-lg"
                onClick={() =>
                  isAuthenticated ? onOpenDashboard() : onOpenAuth('register')
                }
              >
                {isAuthenticated ? 'Go to My Workspace' : 'Create Free Account'}
              </button>
              <button
                className="btn btn-secondary btn-lg"
                onClick={() => onOpenAuth('login')}
              >
                Sign In
              </button>
            </div>
          </div>

          {/* Hero Visual: African SME Photo + Floating CreditReady Card */}
          <div className="hero-visual-stack">
            <div className="hero-photo-frame">
              <img
                src="/images/sme-supermarket-inventory.jpg"
                alt="African retail small business owner checking inventory with a tablet"
              />
            </div>
            <div className="hero-floating-card">
              <div className="preview-top">
                <div>
                  <span className="eyebrow">Verified SME Profile</span>
                  <strong>Kofi &amp; Sons Roastery Ltd.</strong>
                </div>
                <span className="badge badge-emerald">96/100 Lender-Ready</span>
              </div>
              <div className="floating-stats-row">
                <div>
                  <span>Net Margin</span>
                  <strong className="text-emerald">24.8%</strong>
                </div>
                <div>
                  <span>DSCR</span>
                  <strong>3.4x</strong>
                </div>
                <div>
                  <span>Documents</span>
                  <strong>Bank + Tax</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="landing-section">
        <div className="section-container">
          <div className="section-heading">
            <span className="eyebrow">Services We Offer</span>
            <h2>Everything an SME needs to prove creditworthiness</h2>
            <p>
              From raw bank statements and invoices to underwriting-grade financial ratios.
            </p>
          </div>

          <div className="services-grid">
            {SERVICES.map((svc) => (
              <div key={svc.title} className="service-card">
                <span className="service-tag">{svc.tag}</span>
                <h3>{svc.title}</h3>
                <p>{svc.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* African SMEs Showcase Section */}
      <section id="smes" className="landing-section landing-section-alt">
        <div className="section-container">
          <div className="section-heading">
            <span className="eyebrow">Empowering African Enterprises</span>
            <h2>Built for real businesses across retail, agribusiness, and manufacturing</h2>
            <p>
              Whether you run a neighborhood market, roastery, or fashion studio, CreditReady
              translates daily operations into language banks trust.
            </p>
          </div>

          <div className="sme-gallery-grid">
            {SME_SPOTLIGHTS.map((sme) => (
              <article key={sme.name} className="sme-story-card">
                <div className="sme-story-img-wrap">
                  <img src={sme.image} alt={`${sme.name} — ${sme.sector}`} />
                  <span className="sme-sector-pill">{sme.sector}</span>
                </div>
                <div className="sme-story-body">
                  <div className="sme-story-head">
                    <div>
                      <h3>{sme.name}</h3>
                      <span className="muted-text">{sme.location}</span>
                    </div>
                    <span className="badge badge-emerald">{sme.score}</span>
                  </div>
                  <p>{sme.quote}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="landing-section">
        <div className="section-container">
          <div className="section-heading">
            <span className="eyebrow">How It Works</span>
            <h2>From messy records to loan-ready in three steps</h2>
          </div>

          <div className="steps-grid">
            {STEPS.map((st) => (
              <div key={st.num} className="step-card">
                <div className="step-num">{st.num}</div>
                <h3>{st.title}</h3>
                <p>{st.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dark CTA Banner */}
      <section className="landing-section">
        <div className="section-container">
          <div className="cta-banner">
            <div>
              <h2>Ready to see how lenders view your business?</h2>
              <p>
                Create an account for your business or sign in to manage your financial
                records, document extractions, health ratios, and PDF export.
              </p>
            </div>
            <div className="btn-row">
              <button
                className="btn btn-green btn-lg"
                onClick={() => onOpenAuth('register')}
              >
                Start Now
              </button>
              <button
                className="btn btn-secondary btn-lg"
                onClick={() => onOpenAuth('login')}
              >
                Sign In
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="section-container footer-inner">
          <span>© {new Date().getFullYear()} CreditReady — SME Financial Readiness Platform</span>
          <span>Financial Records • Credit Insights</span>
        </div>
      </footer>
    </div>
  );
}
