import { Link } from 'react-router-dom';
import { APP_NAME } from '../../constants/brand';
import BrandLogo from '../BrandLogo';

const Footer = () => {
  return (
    <footer className="bg-surface pt-16 pb-12 border-t border-border text-xs text-ink-secondary">
      <div className="w-full px-4 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
          {/* Brand info */}
          <div className="md:col-span-1 space-y-3">
            <Link to="/" className="inline-flex items-center gap-2.5 group">
              <BrandLogo size={28} />
              <span className="font-editorial text-lg font-bold text-ink-primary tracking-tight">
                {APP_NAME}
              </span>
            </Link>
            <p className="font-sans text-xs text-ink-secondary leading-relaxed">
              An intelligent, resume-grounded interview preparation platform built for technical candidates and engineering leaders.
            </p>
            <div className="pt-2">
              <span className="font-sans text-[11px] text-ink-muted">
                Edition 2.4 &bull; 2026
              </span>
            </div>
          </div>
          
          {/* Product */}
          <div className="space-y-3">
            <h4 className="font-sans text-xs font-semibold text-ink-primary uppercase tracking-wide">
              Product &amp; Suite
            </h4>
            <ul className="space-y-2">
              <li>
                <Link to="/upload" className="hover:text-primary transition-colors">
                  Resume Intelligence Engine
                </Link>
              </li>
              <li>
                <Link to="/mock-interview" className="hover:text-primary transition-colors">
                  Mock Interview Practice
                </Link>
              </li>
              <li>
                <a href="#compare" className="hover:text-primary transition-colors">
                  Platform Comparison
                </a>
              </li>
              <li>
                <a href="#methodology" className="hover:text-primary transition-colors">
                  STAR Answer Methodology
                </a>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div className="space-y-3">
            <h4 className="font-sans text-xs font-semibold text-ink-primary uppercase tracking-wide">
              Compliance &amp; Security
            </h4>
            <ul className="space-y-2">
              <li><span className="hover:text-primary cursor-pointer transition-colors">Candidate Privacy Policy</span></li>
              <li><span className="hover:text-primary cursor-pointer transition-colors">Terms of Service</span></li>
              <li><span className="hover:text-primary cursor-pointer transition-colors">Data Encryption & Storage Standards</span></li>
            </ul>
          </div>

          {/* Infrastructure status */}
          <div className="space-y-3">
            <h4 className="font-sans text-xs font-semibold text-ink-primary uppercase tracking-wide">
              System Telemetry
            </h4>
            <div className="p-3.5 rounded bg-surface-subtle border border-border space-y-2 font-sans text-xs">
              <div className="flex items-center justify-between">
                <span>LLM Provider:</span>
                <span className="text-primary font-semibold">Gemini 2.0 Flash</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Database:</span>
                <span className="text-ink-primary font-semibold">Neon PostgreSQL</span>
              </div>
              <div className="flex items-center justify-between">
                <span>L1 Cache:</span>
                <span className="text-accent font-semibold">Redis Engine</span>
              </div>
            </div>
          </div>
        </div>
        
        {/* Bottom strip */}
        <div className="pt-8 border-t border-border flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-ink-muted">
          <p>© 2026 {APP_NAME}. All engineering benchmarks and interview syllabi reserved.</p>
          <p className="font-sans">Free &amp; Open Interview Preparation</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
