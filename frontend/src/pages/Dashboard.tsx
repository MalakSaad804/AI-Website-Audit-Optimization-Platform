import { lazy, Suspense, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import {
  ScanSearch,
  Globe,
  Activity,
  TriangleAlert,
  ArrowRight,
  ClipboardList,
  Search,
  Gauge,
  Accessibility,
  ShieldCheck,
  Smartphone,
  FileText,
  Sparkles,
} from "lucide-react";

import AnimatedCard from "../components/AnimatedCard";
import ScoreRing from "../components/ScoreRing";

const AuditScene = lazy(
  () => import("../components/AuditScene")
);

const statistics = [
  {
    title: "Total Audits",
    value: "0",
    icon: ScanSearch,
    description: "Completed website audits",
  },
  {
    title: "Total Websites",
    value: "0",
    icon: Globe,
    description: "Saved websites",
  },
  {
    title: "Average Score",
    value: "—",
    icon: Activity,
    description: "Overall website health",
  },
  {
    title: "Issues Found",
    value: "0",
    icon: TriangleAlert,
    description: "Detected website issues",
  },
];

const categories = [
  {
    title: "SEO Analysis",
    icon: Search,
    description: "Improve search engine visibility.",
  },
  {
    title: "Performance",
    icon: Gauge,
    description: "Measure speed and loading metrics.",
  },
  {
    title: "Accessibility",
    icon: Accessibility,
    description: "Create an inclusive experience.",
  },
  {
    title: "Security",
    icon: ShieldCheck,
    description: "Identify basic security issues.",
  },
  {
    title: "Mobile Usability",
    icon: Smartphone,
    description: "Optimize for every screen.",
  },
  {
    title: "Content Quality",
    icon: FileText,
    description: "Improve website content.",
  },
];

function Dashboard() {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleAudit = (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");

    try {
      const value = url.trim();

      if (!value) {
        throw new Error("URL required");
      }

      const normalizedUrl =
        /^https?:\/\//i.test(value)
          ? value
          : `https://${value}`;

      const parsedUrl = new URL(normalizedUrl);

      if (
        !["http:", "https:"].includes(parsedUrl.protocol) ||
        !parsedUrl.hostname.includes(".") ||
        parsedUrl.username ||
        parsedUrl.password
      ) {
        throw new Error("Invalid URL");
      }

      navigate(
        `/audit?url=${encodeURIComponent(parsedUrl.href)}`
      );
    } catch {
      setError("Please enter a valid website URL.");
    }
  };

  return (
    <div className="space-y-7">

      {/* Dashboard Heading */}

      <div>
        <div className="flex items-center gap-2 text-sm font-semibold text-blue-400">
          <Sparkles size={17} />
          AI Website Intelligence
        </div>

        <h1 className="mt-2 text-3xl font-bold text-white">
          Website Audit Overview
        </h1>

        <p className="mt-2 text-sm text-slate-300">
          Discover insights and improve your digital presence.
        </p>
      </div>

      {/* Premium 3D Hero */}

      <section className="premium-hero">

        <div className="hero-grid grid items-center xl:grid-cols-[1.4fr_1fr]">

          <div className="relative z-10 p-6 sm:p-10">

            <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-4 py-2 text-xs font-semibold text-blue-300">
              <Sparkles size={15} />
              AI-POWERED WEBSITE AUDITING
            </div>

            <h2 className="gradient-text mt-6 text-3xl font-extrabold leading-tight sm:text-5xl">
              Unlock your website's full potential.
            </h2>

            <p className="mt-5 max-w-lg text-base leading-7 text-slate-300">
              Analyze SEO, performance, accessibility,
              security and content with intelligent
              website insights.
            </p>

            <form
              onSubmit={handleAudit}
              className="mt-7 space-y-3"
            >

              <div className="flex flex-col gap-3 2xl:flex-row">

                <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-blue-400/25 bg-[#080f22] px-4">

                  <Globe
                    size={21}
                    className="shrink-0 text-blue-400"
                  />

                  <input
                    type="text"
                    value={url}
                    onChange={(event) => {
                      setUrl(event.target.value);
                      setError("");
                    }}
                    placeholder="https://yourwebsite.com"
                    aria-label="Website URL"
                    required
                    className="w-full bg-transparent py-4 text-sm text-white outline-none placeholder:text-slate-400"
                  />

                </div>

                <button
                  type="submit"
                  className="premium-button flex items-center justify-center gap-2 px-6 py-4 text-sm font-semibold"
                >
                  Run Audit
                  <ArrowRight size={18} />
                </button>

              </div>

              {error && (
                <p role="alert" className="text-sm text-red-300">
                  {error}
                </p>
              )}

            </form>

            <div className="mt-6 flex flex-wrap gap-4 text-xs text-slate-300">

              <span className="flex items-center gap-2">
                <ShieldCheck
                  size={16}
                  className="text-blue-400"
                />
                Public website analysis
              </span>

              <span className="flex items-center gap-2">
                <Activity
                  size={16}
                  className="text-blue-400"
                />
                Detailed insights
              </span>

            </div>

          </div>

          {/* Real 3D Animation */}

          <Suspense
            fallback={
              <div className="flex h-[340px] items-center justify-center text-blue-300">
                Loading 3D visualization...
              </div>
            }
          >
            <AuditScene />
          </Suspense>

        </div>

      </section>

      {/* Animated Statistics */}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

        {statistics.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <AnimatedCard
              key={stat.title}
              delay={index * 0.08}
              className="p-5"
            >

              <div className="flex items-center justify-between">

                <p className="text-sm font-medium text-slate-300">
                  {stat.title}
                </p>

                <div className="rounded-xl border border-blue-400/20 bg-blue-500/10 p-3 text-blue-400">
                  <Icon size={22} />
                </div>

              </div>

              <h3 className="mt-5 text-4xl font-bold text-white">
                {stat.value}
              </h3>

              <p className="mt-3 text-xs text-slate-400">
                {stat.description}
              </p>

              <div className="mt-5 h-px bg-gradient-to-r from-blue-500/50 to-transparent" />

            </AnimatedCard>
          );
        })}

      </div>

      {/* Website Health Score */}

      <section className="premium-card p-6">

        <div className="mb-6 flex items-center justify-between">

          <div>
            <h2 className="text-xl font-bold text-white">
              Website Health Intelligence
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Category-wise website analysis
            </p>
          </div>

          <Activity
            className="text-blue-400"
            size={26}
          />

        </div>

        <div className="grid items-center gap-8 md:grid-cols-[220px_1fr]">

          <ScoreRing
            score={null}
            label="Overall Health"
            size={180}
          />

          <div className="space-y-5">

            {categories.map((category) => (
              <div key={category.title}>

                <div className="mb-2 flex justify-between gap-3">

                  <span className="text-sm font-medium text-slate-300">
                    {category.title}
                  </span>

                  <span className="text-xs text-slate-400">
                    Not audited
                  </span>

                </div>

                <div className="h-2 rounded-full bg-slate-800" />

              </div>
            ))}

          </div>

        </div>

      </section>

      {/* Analysis Categories */}

      <section>

        <h2 className="mb-5 text-xl font-bold text-white">
          Intelligent Analysis
        </h2>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">

          {categories.map((category, index) => {
            const Icon = category.icon;

            return (
              <AnimatedCard
                key={category.title}
                delay={index * 0.05}
                className="p-6"
              >

                <div className="inline-flex rounded-xl border border-blue-400/20 bg-blue-500/10 p-4 text-blue-400">
                  <Icon size={25} />
                </div>

                <h3 className="mt-5 text-lg font-semibold text-white">
                  {category.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-slate-400">
                  {category.description}
                </p>

              </AnimatedCard>
            );
          })}

        </div>

      </section>

      {/* Recent Audits */}

      <section className="premium-card p-6">

        <h2 className="text-xl font-bold text-white">
          Recent Audits
        </h2>

        <div className="flex flex-col items-center py-12 text-center">

          <div className="rounded-2xl border border-blue-400/20 bg-blue-500/10 p-5">
            <ClipboardList
              size={40}
              className="text-blue-400"
            />
          </div>

          <h3 className="mt-5 font-semibold text-white">
            No audits yet
          </h3>

          <p className="mt-2 text-sm text-slate-400">
            Start your first website audit to unlock insights.
          </p>

          <button
            onClick={() => navigate("/audit")}
            className="premium-button mt-6 px-6 py-3 text-sm font-semibold"
          >
            Create New Audit
          </button>

        </div>

      </section>

    </div>
  );
}

export default Dashboard;