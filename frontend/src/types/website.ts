// ==========================================
// Website Health Status
// ==========================================

export type WebsiteHealthStatus =
  | "healthy"
  | "needs_improvement"
  | "poor";

export type WebsiteHealthFilter =
  | "all"
  | WebsiteHealthStatus;

// ==========================================
// Website Issue Summary
// ==========================================

export interface WebsiteIssueSummary {
  total: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
}

// ==========================================
// Website Item
// ==========================================

export interface Website {
  _id: string;

  domain: string;

  websiteTitle?: string;

  url: string;

  finalUrl?: string;

  latestAuditId: string;

  latestScore: number;

  latestStatus: "completed" | "partial";

  latestAuditDate: string;

  firstAuditDate: string;

  coverage?: number | null;

  issueSummary?: WebsiteIssueSummary;

  totalRecommendations: number;

  totalAudits: number;

  averageScore: number;

  healthStatus: WebsiteHealthStatus;
}

// ==========================================
// Website Statistics
// ==========================================

export interface WebsiteStatistics {
  totalWebsites: number;

  totalAudits: number;

  healthyWebsites: number;

  needsImprovement: number;

  poorWebsites: number;

  averageScore: number | null;
}

// ==========================================
// Pagination
// ==========================================

export interface WebsitePagination {
  page: number;

  limit: number;

  total: number;

  totalPages: number;

  hasNextPage: boolean;

  hasPreviousPage: boolean;
}

// ==========================================
// Website Filters
// ==========================================

export interface WebsiteFilters {
  page?: number;

  limit?: number;

  search?: string;

  health?: WebsiteHealthFilter;
}

// ==========================================
// API Response
// ==========================================

export interface WebsitesResponse {
  success: boolean;

  message: string;

  statistics: WebsiteStatistics;

  websites: Website[];

  pagination: WebsitePagination;
}