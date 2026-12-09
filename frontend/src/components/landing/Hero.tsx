import { Icon } from "@iconify/react";
import { Link } from 'react-router-dom';

const Hero = () => {
  return (
    <section className="relative overflow-hidden pt-12 pb-20 md:pt-20 md:pb-28 border-b border-border bg-canvas">
      {/* Subtle studio grid + soft Dribbble ambient radial highlight */}
      <div className="absolute inset-0 bg-editorial-grid pointer-events-none opacity-80" />
      <div className="absolute -top-24 right-0 w-[520px] h-[520px] rounded-full bg-gradient-to-br from-primary/10 via-accent/10 to-transparent blur-3xl pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Asymmetric 12-Column Hero Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Column: 7 Cols on Desktop */}
          <div className="lg:col-span-7 space-y-6 text-left">
            {/* Category Tag */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface border border-border shadow-subtle text-xs font-sans font-medium text-ink-secondary">
              <span className="w-2 h-2 rounded-full bg-primary" />
              <span>Career Intelligence &bull; 2026</span>
            </div>

            {/* Heading */}
            <h1 className="font-editorial text-4xl sm:text-6xl lg:text-[4.25rem] text-ink-primary leading-[1.08] tracking-tight">
              Prepare with purpose.<br />
              <span className="font-semibold text-primary">
                Interview with confidence.
              </span>
            </h1>

            {/* Description */}
            <p className="font-sans text-base sm:text-lg text-ink-secondary leading-relaxed max-w-2xl">
              Turn your experience into a personalized interview preparation plan.
              Analyze your resume, discover relevant technical questions, and practice
              with an AI interview coach trained on production engineering benchmarks.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
              <Link
                to="/auth/signup"
                className="btn-primary text-sm shadow-card group"
              >
                <span>Upload Resume &bull; Start Assessment</span>
                <Icon icon="solar:arrow-right-bold-duotone" className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <a
                href="#methodology"
                className="btn-secondary text-sm"
              >
                <span>Explore the STAR Method</span>
              </a>
            </div>

            {/* Architectural Trust Points */}
            <div className="pt-6 border-t border-border grid grid-cols-3 gap-4 max-w-xl">
              <div className="space-y-1">
                <span className="font-sans text-xl sm:text-2xl font-bold text-ink-primary tabular-nums">
                  15+
                </span>
                <p className="text-xs text-ink-secondary font-medium">
                  Verified Engineering Stacks
                </p>
              </div>
              <div className="space-y-1">
                <span className="font-sans text-xl sm:text-2xl font-bold text-ink-primary tabular-nums">
                  &lt;1.2s
                </span>
                <p className="text-xs text-ink-secondary font-medium">
                  Sub-second Cache Latency
                </p>
              </div>
              <div className="space-y-1">
                <span className="font-sans text-xl sm:text-2xl font-bold text-primary tabular-nums">
                  100%
                </span>
                <p className="text-xs text-ink-secondary font-medium">
                  Grounded in Your Document
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: 5 Cols on Desktop - Realistic Editorial Assessment Preview */}
          <div className="lg:col-span-5">
            <div className="card-swiss bg-surface p-6 shadow-elevated relative overflow-hidden">
              {/* Document Assessment Header */}
              <div className="flex items-center justify-between pb-4 border-b border-border text-xs font-sans text-ink-secondary">
                <div className="flex items-center gap-2">
                  <Icon icon="solar:file-check-bold-duotone" className="w-3.5 h-3.5 text-primary" />
                  <span className="font-semibold text-ink-primary">Candidate Intelligence Report</span>
                </div>
                <span className="px-2 py-0.5 rounded bg-primary-light text-primary font-semibold text-[11px]">
                  Active Profile
                </span>
              </div>

              {/* Candidate Metadata Breakdown */}
              <div className="py-4 space-y-3">
                <div className="flex justify-between items-baseline text-xs">
                  <span className="text-ink-secondary font-sans text-xs">Identified Role</span>
                  <span className="font-semibold text-ink-primary">Senior Full Stack Architect</span>
                </div>
                <div className="flex justify-between items-baseline text-xs">
                  <span className="text-ink-secondary font-sans text-xs">Demonstrated Stack</span>
                  <span className="font-sans text-xs text-ink-primary font-medium">
                    React &bull; Python &bull; PostgreSQL
                  </span>
                </div>
                <div className="flex justify-between items-baseline text-xs">
                  <span className="text-ink-secondary font-sans text-xs">Experience Evaluation</span>
                  <span className="text-ink-primary font-semibold">4.5 Years &bull; High Signal</span>
                </div>
              </div>

              {/* Sample High-Signal Question Card */}
              <div className="p-4 rounded border border-border bg-surface-subtle space-y-2.5 mt-2 text-left">
                <div className="flex items-center justify-between">
                  <span className="font-sans text-[11px] text-primary font-semibold px-2 py-0.5 rounded bg-surface border border-border">
                    Question 01 &bull; System Design
                  </span>
                  <span className="text-[11px] font-sans text-accent font-semibold">High Priority</span>
                </div>
                <p className="font-sans text-sm font-medium text-ink-primary leading-snug">
                  "How would you architect a connection-pooled cache invalidation strategy for Neon PostgreSQL when running under serverless FastAPI microservices?"
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <span className="text-[11px] font-sans px-2 py-0.5 rounded bg-surface border border-border text-ink-secondary">
                    FastAPI
                  </span>
                  <span className="text-[11px] font-sans px-2 py-0.5 rounded bg-surface border border-border text-ink-secondary">
                    Redis Cache
                  </span>
                  <span className="text-[11px] font-sans px-2 py-0.5 rounded bg-surface border border-border text-ink-secondary">
                    SQLAlchemy
                  </span>
                </div>
              </div>

              {/* Coach Telemetry Preview */}
              <div className="mt-4 pt-4 border-t border-border flex items-center justify-between text-xs text-ink-secondary">
                <div className="flex items-center gap-2">
                  <Icon icon="solar:code-2-bold-duotone" className="w-3.5 h-3.5 text-accent" />
                  <span className="font-sans text-xs">STAR Coaching: Active</span>
                </div>
                <span className="text-primary font-semibold text-xs flex items-center gap-1">
                  <Icon icon="solar:check-circle-bold-duotone" className="w-3.5 h-3.5" /> Ready for Practice
                </span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};

export default Hero;
