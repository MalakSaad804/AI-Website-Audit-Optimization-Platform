import { useMemo, useState } from "react";

import {
  Search,
  Filter,
  RotateCcw,
  Sparkles,
  ListChecks,
  AlertTriangle,
  ShieldCheck,
  SlidersHorizontal,
  ArrowDownUp,
  SearchX,
} from "lucide-react";

import AIRecommendationCard from "./AIRecommendationCard";

import type {
  AIRecommendation,
  AIPriorityFilter,
  AICategoryFilter,
} from "../types/ai";

// ==========================================
// Component Props
// ==========================================

interface AIRecommendationsProps {
  recommendations: AIRecommendation[];
}

type SortOption =
  | "priority"
  | "title"
  | "category"
  | "ai_enhanced";

type SourceFilter =
  | "all"
  | "ai_enhanced"
  | "rule_based";

// ==========================================
// Configuration
// ==========================================

const priorityOrder = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

const categories = [
  { value: "all", label: "All Categories" },
  { value: "seo", label: "SEO" },
  { value: "performance", label: "Performance" },
  { value: "accessibility", label: "Accessibility" },
  { value: "mobile", label: "Mobile Responsiveness" },
  { value: "security", label: "Security" },
  { value: "content", label: "Content Quality" },
] as const;

const priorities = [
  { value: "all", label: "All Priorities" },
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
] as const;

const selectClass =
  "min-h-11 w-full rounded-xl border border-[#243554] bg-[#050b19] px-3 py-3 text-sm text-white outline-none transition focus:border-blue-400";

// ==========================================
// Main Component
// ==========================================

function AIRecommendations({
  recommendations,
}: AIRecommendationsProps) {

  const [search, setSearch] = useState("");

  const [priority, setPriority] =
    useState<AIPriorityFilter>("all");

  const [category, setCategory] =
    useState<AICategoryFilter>("all");

  const [source, setSource] =
    useState<SourceFilter>("all");

  const [sortBy, setSortBy] =
    useState<SortOption>("priority");

  // ========================================
  // Recommendation Statistics
  // ========================================

  const statistics = useMemo(() => {

    return {
      total: recommendations.length,

      critical: recommendations.filter(
        (item) => item.priority === "critical"
      ).length,

      high: recommendations.filter(
        (item) => item.priority === "high"
      ).length,

      medium: recommendations.filter(
        (item) => item.priority === "medium"
      ).length,

      low: recommendations.filter(
        (item) => item.priority === "low"
      ).length,

      aiEnhanced: recommendations.filter(
        (item) => item.aiEnhanced && item.aiAdvice
      ).length,

      ruleBased: recommendations.filter(
        (item) => !item.aiEnhanced || !item.aiAdvice
      ).length,
    };

  }, [recommendations]);

  // ========================================
  // Filter and Sort Recommendations
  // ========================================

  const filteredRecommendations = useMemo(() => {

    const query = search.trim().toLowerCase();

    const results = recommendations.filter((item) => {

      const hasAIAdvice = Boolean(
        item.aiEnhanced && item.aiAdvice
      );

      const categoryLabel =
        categories.find(
          (entry) => entry.value === item.category
        )?.label ?? item.category;

      const searchableText = [
        item.title,
        item.description,
        item.category,
        categoryLabel,
        item.priority,
        item.evidenceId,
        item.evidence,
        item.aiAdvice?.title,
        item.aiAdvice?.explanation,
        item.aiAdvice?.expectedBenefit,
        item.aiAdvice?.verification,
        ...(item.aiAdvice?.actionSteps ?? []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !query || searchableText.includes(query);

      const matchesPriority =
        priority === "all" ||
        item.priority === priority;

      const matchesCategory =
        category === "all" ||
        item.category === category;

      const matchesSource =
        source === "all" ||
        (source === "ai_enhanced" && hasAIAdvice) ||
        (source === "rule_based" && !hasAIAdvice);

      return (
        matchesSearch &&
        matchesPriority &&
        matchesCategory &&
        matchesSource
      );

    });

    return results.sort((a, b) => {

      const priorityDifference =
        priorityOrder[a.priority] -
        priorityOrder[b.priority];

      switch (sortBy) {

        case "title":
          return a.title.localeCompare(b.title);

        case "category":
          return (
            a.category.localeCompare(b.category) ||
            priorityDifference
          );

        case "ai_enhanced":
          return (
            Number(Boolean(b.aiEnhanced && b.aiAdvice)) -
            Number(Boolean(a.aiEnhanced && a.aiAdvice)) ||
            priorityDifference
          );

        default:
          return (
            priorityDifference ||
            a.title.localeCompare(b.title)
          );
      }

    });

  }, [
    recommendations,
    search,
    priority,
    category,
    source,
    sortBy,
  ]);

  // ========================================
  // Reset Filters
  // ========================================

  const resetFilters = () => {
    setSearch("");
    setPriority("all");
    setCategory("all");
    setSource("all");
    setSortBy("priority");
  };

  const hasActiveFilters =
    search.trim() !== "" ||
    priority !== "all" ||
    category !== "all" ||
    source !== "all" ||
    sortBy !== "priority";

  const priorityCards = [
    {
      label: "Critical",
      value: "critical",
      count: statistics.critical,
      color: "text-red-400",
      background: "bg-red-500/10",
    },
    {
      label: "High",
      value: "high",
      count: statistics.high,
      color: "text-orange-400",
      background: "bg-orange-500/10",
    },
    {
      label: "Medium",
      value: "medium",
      count: statistics.medium,
      color: "text-amber-400",
      background: "bg-amber-500/10",
    },
    {
      label: "Low",
      value: "low",
      count: statistics.low,
      color: "text-blue-400",
      background: "bg-blue-500/10",
    },
  ] as const;

  // ========================================
  // Render
  // ========================================

  return (
    <div className="min-w-0 space-y-6">

      {/* Header */}

      <section className="premium-card p-5 sm:p-6">

        <div className="flex items-start gap-3">

          <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
            <ListChecks size={25} />
          </div>

          <div className="min-w-0">

            <h2 className="text-xl font-bold text-white">
              Intelligent Recommendations
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Explore evidence-based website improvements
              and supplementary AI-powered optimization
              guidance.
            </p>

          </div>

        </div>

        {/* Summary Statistics */}

        <div className="mt-6 grid gap-3 sm:grid-cols-3">

          <div className="rounded-xl border border-[#243554] bg-[#0b1427] p-4">

            <ListChecks
              size={23}
              className="text-blue-400"
            />

            <p className="mt-3 text-3xl font-bold text-white">
              {statistics.total}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Total Recommendations
            </p>

          </div>

          <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">

            <Sparkles
              size={23}
              className="text-cyan-400"
            />

            <p className="mt-3 text-3xl font-bold text-white">
              {statistics.aiEnhanced}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              AI Enhanced
            </p>

          </div>

          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">

            <ShieldCheck
              size={23}
              className="text-emerald-400"
            />

            <p className="mt-3 text-3xl font-bold text-white">
              {statistics.ruleBased}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Without AI Advice
            </p>

          </div>

        </div>

      </section>

      {/* Priority Quick Filters */}

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">

        {priorityCards.map((item) => (

          <button
            key={item.value}
            type="button"
            aria-pressed={priority === item.value}
            onClick={() =>
              setPriority(
                priority === item.value
                  ? "all"
                  : item.value
              )
            }
            className={`min-w-0 rounded-2xl border p-4 text-left transition ${
              priority === item.value
                ? "border-blue-400 bg-blue-500/10"
                : "border-[#243554] bg-[#0b1427] hover:border-blue-500/40"
            }`}
          >

            <div
              className={`inline-flex rounded-xl p-2 ${item.background} ${item.color}`}
            >
              <AlertTriangle size={20} />
            </div>

            <p
              className={`mt-3 text-2xl font-bold ${item.color}`}
            >
              {item.count}
            </p>

            <p className="mt-1 text-sm text-slate-300">
              {item.label} Priority
            </p>

          </button>

        ))}

      </section>

      {/* Search and Filters */}

      <section className="premium-card p-5 sm:p-6">

        <div className="flex flex-wrap items-center justify-between gap-3">

          <h3 className="flex items-center gap-2 font-bold text-white">

            <SlidersHorizontal
              size={21}
              className="text-blue-400"
            />

            Search & Filter

          </h3>

          <button
            type="button"
            disabled={!hasActiveFilters}
            onClick={resetFilters}
            className="flex min-h-11 items-center gap-2 rounded-xl border border-[#243554] px-3 py-2 text-sm text-blue-300 transition hover:bg-blue-500/10 disabled:opacity-40"
          >

            <RotateCcw size={16} />

            Reset Filters

          </button>

        </div>

        {/* Search Input */}

        <div className="mt-5">

          <label
            htmlFor="ai-recommendation-search"
            className="mb-2 block text-sm text-slate-300"
          >
            Search Recommendations
          </label>

          <div className="relative">

            <Search
              size={20}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              id="ai-recommendation-search"
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search findings, solutions or AI advice..."
              className="min-h-12 w-full rounded-xl border border-[#243554] bg-[#050b19] py-3 pl-12 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-400"
            />

          </div>

        </div>

        {/* Dropdown Filters */}

        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          {/* Priority Filter */}

          <div>

            <label
              htmlFor="ai-priority-filter"
              className="mb-2 block text-sm text-slate-300"
            >
              Priority
            </label>

            <select
              id="ai-priority-filter"
              value={priority}
              onChange={(event) =>
                setPriority(
                  event.target.value as AIPriorityFilter
                )
              }
              className={selectClass}
            >

              {priorities.map((item) => (

                <option
                  key={item.value}
                  value={item.value}
                >

                  {item.label}

                  {" ("}

                  {item.value === "all"
                    ? statistics.total
                    : statistics[item.value]}

                  {")"}

                </option>

              ))}

            </select>

          </div>

          {/* Category Filter */}

          <div>

            <label
              htmlFor="ai-category-filter"
              className="mb-2 block text-sm text-slate-300"
            >
              Audit Category
            </label>

            <select
              id="ai-category-filter"
              value={category}
              onChange={(event) =>
                setCategory(
                  event.target.value as AICategoryFilter
                )
              }
              className={selectClass}
            >

              {categories.map((item) => (

                <option
                  key={item.value}
                  value={item.value}
                >

                  {item.label}

                  {" ("}

                  {item.value === "all"
                    ? statistics.total
                    : recommendations.filter(
                        (recommendation) =>
                          recommendation.category ===
                          item.value
                      ).length}

                  {")"}

                </option>

              ))}

            </select>

          </div>

          {/* Source Filter */}

          <div>

            <label
              htmlFor="ai-source-filter"
              className="mb-2 block text-sm text-slate-300"
            >
              Advice Type
            </label>

            <select
              id="ai-source-filter"
              value={source}
              onChange={(event) =>
                setSource(
                  event.target.value as SourceFilter
                )
              }
              className={selectClass}
            >

              <option value="all">
                All Recommendations
              </option>

              <option value="ai_enhanced">
                AI Enhanced ({statistics.aiEnhanced})
              </option>

              <option value="rule_based">
                Without AI Advice ({statistics.ruleBased})
              </option>

            </select>

          </div>

          {/* Sorting */}

          <div>

            <label
              htmlFor="ai-sort-filter"
              className="mb-2 flex items-center gap-2 text-sm text-slate-300"
            >

              <ArrowDownUp size={15} />

              Sort By

            </label>

            <select
              id="ai-sort-filter"
              value={sortBy}
              onChange={(event) =>
                setSortBy(
                  event.target.value as SortOption
                )
              }
              className={selectClass}
            >

              <option value="priority">
                Highest Priority First
              </option>

              <option value="title">
                Title A-Z
              </option>

              <option value="category">
                Category A-Z
              </option>

              <option value="ai_enhanced">
                AI Enhanced First
              </option>

            </select>

          </div>

        </div>

        {/* Filter Result Count */}

        <div
          aria-live="polite"
          className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#243554] pt-4"
        >

          <p className="flex items-center gap-2 text-sm text-slate-400">

            <Filter
              size={16}
              className="text-blue-400"
            />

            Showing

            <span className="font-semibold text-white">
              {filteredRecommendations.length}
            </span>

            of {statistics.total} recommendations

          </p>

          {hasActiveFilters && (

            <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs text-blue-300">

              Filters Active

            </span>

          )}

        </div>

      </section>

      {/* Recommendation Results */}

      {filteredRecommendations.length > 0 ? (

        <div className="space-y-4">

          {filteredRecommendations.map((recommendation) => (

            <AIRecommendationCard
              key={recommendation.evidenceId}
              recommendation={recommendation}
            />

          ))}

        </div>

      ) : (

        <section className="premium-card p-8 text-center sm:p-12">

          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-400">

            <SearchX size={32} />

          </div>

          <h3 className="mt-5 text-lg font-bold text-white">

            {statistics.total === 0
              ? "No Recommendations Available"
              : "No Matching Recommendations"}

          </h3>

          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-400">

            {statistics.total === 0
              ? "No improvement recommendations were produced by the evaluated audit checks."
              : "Try changing your search query or resetting the selected filters."}

          </p>

          {hasActiveFilters && (

            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
            >

              <RotateCcw size={17} />

              Reset All Filters

            </button>

          )}

        </section>

      )}

    </div>
  );
}

export default AIRecommendations;