import { useState } from "react";

import {
  Lightbulb,
  Search,
  ListFilter,
  RotateCcw,
  SearchX,
  CheckCircle2,
  ArrowDownWideNarrow,
} from "lucide-react";

import type {
  AuditRecommendation,
  AuditCategory,
  IssuePriority,
} from "../types/audit";

// ==========================================
// Component Props
// ==========================================

interface AuditRecommendationsProps {
  recommendations: AuditRecommendation[];
}

// ==========================================
// Filter Types
// ==========================================

type PriorityFilter = "all" | IssuePriority;

type CategoryFilter = "all" | AuditCategory;

type SortOption =
  | "priority_high"
  | "priority_low"
  | "title_az"
  | "title_za";

// ==========================================
// Category Configuration
// ==========================================

const categoryLabels: Record<AuditCategory, string> = {
  seo: "SEO",
  performance: "Performance",
  accessibility: "Accessibility",
  mobile: "Mobile Friendly",
  security: "Security",
  content: "Content Quality",
};

const categoryOptions: {
  value: CategoryFilter;
  label: string;
}[] = [
  { value: "all", label: "All Categories" },
  { value: "seo", label: "SEO" },
  { value: "performance", label: "Performance" },
  { value: "accessibility", label: "Accessibility" },
  { value: "mobile", label: "Mobile Friendly" },
  { value: "security", label: "Security" },
  { value: "content", label: "Content Quality" },
];

// ==========================================
// Priority Configuration
// ==========================================

const priorityStyles: Record<IssuePriority, string> = {
  critical: "bg-red-500/15 text-red-400",
  high: "bg-orange-500/15 text-orange-400",
  medium: "bg-yellow-500/15 text-yellow-400",
  low: "bg-blue-500/15 text-blue-400",
};

const priorityRank: Record<IssuePriority, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

const priorityOptions: {
  value: PriorityFilter;
  label: string;
}[] = [
  { value: "all", label: "All Priorities" },
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

// ==========================================
// Filter Button Styles
// ==========================================

function getFilterStyle(active: boolean) {
  const base =
    "rounded-lg border px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-blue-400";

  return active
    ? `${base} border-blue-400/40 bg-blue-500/20 text-blue-300`
    : `${base} border-slate-700 bg-slate-800/50 text-slate-300 hover:border-blue-400/30 hover:text-white`;
}

// ==========================================
// Audit Recommendations Component
// ==========================================

function AuditRecommendations({
  recommendations,
}: AuditRecommendationsProps) {
  const [search, setSearch] = useState("");

  const [priorityFilter, setPriorityFilter] =
    useState<PriorityFilter>("all");

  const [categoryFilter, setCategoryFilter] =
    useState<CategoryFilter>("all");

  const [sortBy, setSortBy] =
    useState<SortOption>("priority_high");

  const items = recommendations || [];

  const normalizedSearch =
    search.trim().toLowerCase();

  // ========================================
  // Priority Statistics
  // ========================================

  const priorityCounts: Record<IssuePriority, number> = {
    critical: items.filter(
      (item) => item.priority === "critical"
    ).length,

    high: items.filter(
      (item) => item.priority === "high"
    ).length,

    medium: items.filter(
      (item) => item.priority === "medium"
    ).length,

    low: items.filter(
      (item) => item.priority === "low"
    ).length,
  };

  // ========================================
  // Category Statistics
  // ========================================

  const categoryCounts: Record<AuditCategory, number> = {
    seo: items.filter(
      (item) => item.category === "seo"
    ).length,

    performance: items.filter(
      (item) => item.category === "performance"
    ).length,

    accessibility: items.filter(
      (item) => item.category === "accessibility"
    ).length,

    mobile: items.filter(
      (item) => item.category === "mobile"
    ).length,

    security: items.filter(
      (item) => item.category === "security"
    ).length,

    content: items.filter(
      (item) => item.category === "content"
    ).length,
  };

  // ========================================
  // Search and Filter Recommendations
  // ========================================

  const filteredRecommendations = items
    .map((recommendation, index) => ({
      recommendation,
      originalIndex: index,
    }))
    .filter(({ recommendation }) => {
      const searchableText = [
        recommendation.title,
        recommendation.description,
        recommendation.priority,
        recommendation.category,
        categoryLabels[recommendation.category],
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !normalizedSearch ||
        searchableText.includes(normalizedSearch);

      const matchesPriority =
        priorityFilter === "all" ||
        recommendation.priority === priorityFilter;

      const matchesCategory =
        categoryFilter === "all" ||
        recommendation.category === categoryFilter;

      return (
        matchesSearch &&
        matchesPriority &&
        matchesCategory
      );
    })
    .sort((a, b) => {
      const first = a.recommendation;
      const second = b.recommendation;

      switch (sortBy) {
        case "priority_high":
          return (
            priorityRank[second.priority] -
            priorityRank[first.priority]
          );

        case "priority_low":
          return (
            priorityRank[first.priority] -
            priorityRank[second.priority]
          );

        case "title_az":
          return first.title.localeCompare(
            second.title
          );

        case "title_za":
          return second.title.localeCompare(
            first.title
          );

        default:
          return 0;
      }
    });

  // ========================================
  // Reset Filters
  // ========================================

  const hasActiveFilters =
    search !== "" ||
    priorityFilter !== "all" ||
    categoryFilter !== "all" ||
    sortBy !== "priority_high";

  function resetFilters() {
    setSearch("");
    setPriorityFilter("all");
    setCategoryFilter("all");
    setSortBy("priority_high");
  }

  return (
    <section className="premium-card min-w-0 space-y-6 p-4 sm:p-6">

      {/* Recommendations Header */}

      <div className="flex items-start gap-3">

        <div className="shrink-0 rounded-xl border border-yellow-400/20 bg-yellow-500/10 p-3">

          <Lightbulb
            size={24}
            className="text-yellow-400"
          />

        </div>

        <div className="min-w-0">

          <h2 className="break-words text-lg font-bold text-white sm:text-xl">
            Optimization Recommendations
            {" "}({items.length})
          </h2>

          <p className="mt-1 text-sm leading-relaxed text-slate-400">
            Discover actionable improvements based on
            your website audit findings.
          </p>

        </div>

      </div>

      {/* Recommendation Statistics */}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">

        {(
          [
            "critical",
            "high",
            "medium",
            "low",
          ] as const
        ).map((priority) => (

          <button
            key={priority}
            type="button"
            aria-pressed={priorityFilter === priority}
            onClick={() =>
              setPriorityFilter((previous) =>
                previous === priority
                  ? "all"
                  : priority
              )
            }
            className={`min-w-0 rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-blue-400 ${
              priorityStyles[priority]
            } ${
              priorityFilter === priority
                ? "border-blue-400/60"
                : "border-slate-700/50 hover:border-blue-400/30"
            }`}
          >

            <span className="block text-xs font-medium capitalize">
              {priority}
            </span>

            <span className="mt-2 block text-2xl font-bold">
              {priorityCounts[priority]}
            </span>

          </button>

        ))}

      </div>

      {/* Filter Controls */}

      {items.length > 0 && (

        <div className="space-y-5 rounded-xl border border-slate-700/60 bg-slate-900/40 p-4">

          <div className="flex flex-wrap items-center justify-between gap-3">

            <div className="flex items-center gap-2">

              <ListFilter
                size={19}
                className="shrink-0 text-blue-400"
              />

              <h3 className="font-semibold text-white">
                Search and Filter
              </h3>

            </div>

            <button
              type="button"
              onClick={resetFilters}
              disabled={!hasActiveFilters}
              className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >

              <RotateCcw size={14} />

              Reset Filters

            </button>

          </div>

          {/* Search Input */}

          <label className="block">

            <span className="mb-2 block text-xs font-medium text-slate-400">
              Search Recommendations
            </span>

            <span className="relative block">

              <Search
                size={19}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search titles, solutions or categories..."
                maxLength={200}
                className="w-full min-w-0 rounded-lg border border-slate-700 bg-slate-800/60 py-3 pl-10 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-400"
              />

            </span>

          </label>

          {/* Priority Filters */}

          <div>

            <p className="mb-3 text-xs font-medium text-slate-400">
              Recommendation Priority
            </p>

            <div
              role="group"
              aria-label="Filter recommendations by priority"
              className="flex flex-wrap gap-2"
            >

              {priorityOptions.map((option) => {

                const count =
                  option.value === "all"
                    ? items.length
                    : priorityCounts[option.value];

                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={
                      priorityFilter === option.value
                    }
                    onClick={() =>
                      setPriorityFilter(option.value)
                    }
                    className={getFilterStyle(
                      priorityFilter === option.value
                    )}
                  >

                    {option.label} ({count})

                  </button>
                );
              })}

            </div>

          </div>

          {/* Category and Sorting Controls */}

          <div className="grid min-w-0 gap-4 sm:grid-cols-2">

            <label className="min-w-0">

              <span className="mb-2 block text-xs font-medium text-slate-400">
                Audit Category
              </span>

              <select
                value={categoryFilter}
                onChange={(event) =>
                  setCategoryFilter(
                    event.target.value as CategoryFilter
                  )
                }
                className="w-full min-w-0 rounded-lg border border-slate-700 bg-slate-800 px-3 py-3 text-sm text-white outline-none focus:border-blue-400"
              >

                {categoryOptions.map((option) => {

                  const count =
                    option.value === "all"
                      ? items.length
                      : categoryCounts[option.value];

                  return (
                    <option
                      key={option.value}
                      value={option.value}
                    >
                      {option.label} ({count})
                    </option>
                  );
                })}

              </select>

            </label>

            <label className="min-w-0">

              <span className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-400">

                <ArrowDownWideNarrow size={14} />

                Sort Recommendations

              </span>

              <select
                value={sortBy}
                onChange={(event) =>
                  setSortBy(
                    event.target.value as SortOption
                  )
                }
                className="w-full min-w-0 rounded-lg border border-slate-700 bg-slate-800 px-3 py-3 text-sm text-white outline-none focus:border-blue-400"
              >

                <option value="priority_high">
                  Highest Priority First
                </option>

                <option value="priority_low">
                  Lowest Priority First
                </option>

                <option value="title_az">
                  Title: A to Z
                </option>

                <option value="title_za">
                  Title: Z to A
                </option>

              </select>

            </label>

          </div>

          {/* Results Counter */}

          <div
            role="status"
            aria-live="polite"
            className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-700/60 pt-4"
          >

            <p className="text-xs text-slate-400">

              Showing{" "}

              <span className="font-bold text-blue-300">
                {filteredRecommendations.length}
              </span>

              {" "}of {items.length} recommendations

            </p>

            {hasActiveFilters && (

              <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs text-blue-300">
                Filters or Sorting Active
              </span>

            )}

          </div>

        </div>

      )}

      {/* No Recommendations State */}

      {items.length === 0 ? (

        <div className="rounded-xl border border-green-500/20 bg-green-500/5 p-8 text-center">

          <CheckCircle2
            size={36}
            className="mx-auto text-green-400"
          />

          <h3 className="mt-4 font-semibold text-white">
            No Recommendations Available
          </h3>

          <p className="mt-2 text-sm text-slate-400">
            No recommendations were generated from
            the evaluated checks.
          </p>

        </div>

      ) : filteredRecommendations.length === 0 ? (

        /* No Matching Results State */

        <div className="rounded-xl border border-slate-700/60 bg-slate-800/30 p-8 text-center">

          <SearchX
            size={36}
            className="mx-auto text-slate-500"
          />

          <h3 className="mt-4 font-semibold text-white">
            No Matching Recommendations
          </h3>

          <p className="mt-2 text-sm text-slate-400">
            Try changing your search, priority or
            category filters.
          </p>

          <button
            type="button"
            onClick={resetFilters}
            className="mx-auto mt-5 flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500"
          >

            <RotateCcw size={15} />

            Clear Filters

          </button>

        </div>

      ) : (

        /* Recommendations List */

        <div className="space-y-3">

          {filteredRecommendations.map(
            ({ recommendation, originalIndex }) => (

              <article
                key={
                  recommendation._id ||
                  originalIndex
                }
                className="min-w-0 rounded-xl border border-slate-700/60 bg-slate-800/30 p-4 transition-colors hover:border-blue-400/25"
              >

                <div className="flex items-start gap-3">

                  <div className="shrink-0 rounded-lg bg-yellow-500/10 p-2">

                    <Lightbulb
                      size={19}
                      className="text-yellow-400"
                    />

                  </div>

                  <div className="min-w-0 flex-1">

                    <div className="flex flex-wrap items-center gap-2">

                      <h3 className="break-words font-semibold text-white">
                        {recommendation.title}
                      </h3>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                          priorityStyles[
                            recommendation.priority
                          ]
                        }`}
                      >
                        {recommendation.priority}
                      </span>

                      <span className="rounded-full bg-slate-700/60 px-3 py-1 text-xs text-slate-300">

                        {
                          categoryLabels[
                            recommendation.category
                          ]
                        }

                      </span>

                    </div>

                    <p className="mt-3 text-xs font-semibold text-blue-300">
                      Recommended Solution
                    </p>

                    <p className="mt-1 break-words text-sm leading-relaxed text-slate-300">
                      {recommendation.description}
                    </p>

                  </div>

                </div>

              </article>

            )
          )}

        </div>

      )}

    </section>
  );
}

export default AuditRecommendations;