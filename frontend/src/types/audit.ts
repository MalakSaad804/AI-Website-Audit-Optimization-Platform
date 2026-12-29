// ==========================================
// Audit status types
// ==========================================

export type AuditStatus =
  | "pending"
  | "running"
  | "completed"
  | "partial"
  | "failed"
  | "cancelled";

export type CategoryStatus =
  | "pending"
  | "completed"
  | "partial"
  | "failed"
  | "skipped";

export type AuditCategory =
  | "seo"
  | "performance"
  | "accessibility"
  | "mobile"
  | "security"
  | "content";

export type HealthStatus =
  | "Excellent"
  | "Good"
  | "Needs Improvement"
  | "Poor"
  | "Not Evaluated";

export type CheckStatus =
  | "passed"
  | "failed"
  | "warning"
  | "not_tested";

export type IssuePriority =
  | "critical"
  | "high"
  | "medium"
  | "low";

export type IssueSeverity =
  | IssuePriority
  | "info";

// ==========================================
// Audit check
// ==========================================

export interface AuditCheck {
  name: string;
  status: CheckStatus;
  message: string;
  recommendation: string;
  severity: IssueSeverity;
  value?: unknown;
}

// ==========================================
// Category analysis
// ==========================================

export interface CategoryAnalysis {
  score: number | null;
  status: CategoryStatus;
  summary: string;
  checks: AuditCheck[];
  metrics: Record<string, unknown>;
}

// ==========================================
// Category score
// ==========================================

export interface CategoryScore {
  category: AuditCategory;
  label: string;
  score: number | null;
  weight: number;
  status: CategoryStatus;
  weightedContribution: number | null;
}

// ==========================================
// Issue summary
// ==========================================

export interface IssueSummary {
  total: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
}

// ==========================================
// Check statistics
// ==========================================

export interface CheckStatistics {
  totalChecks: number;
  passedChecks: number;
  failedChecks: number;
  warningChecks: number;
  notTestedChecks: number;
  testedChecks: number;
  coverage: number;
}

// ==========================================
// Audit recommendation
// ==========================================

export interface AuditRecommendation {
  _id?: string;
  title: string;
  description: string;
  category: AuditCategory;
  priority: IssuePriority;
}

// ==========================================
// Audit history item
// ==========================================

export interface AuditHistoryItem {
  _id: string;
  url: string;
  finalUrl?: string;
  domain: string;
  websiteTitle?: string;

  status: AuditStatus;
  progress: number;
  currentStep: string;

  overallScore: number | null;
  healthStatus: HealthStatus;

  issueSummary: IssueSummary;
  checkStatistics: CheckStatistics;

  totalRecommendations: number;

  duration?: number | null;
  createdAt: string;
  completedAt?: string | null;
}

// ==========================================
// Complete audit report
// ==========================================

export interface Audit extends AuditHistoryItem {
  user: string;

  availableWeight: number;

  categoryScores: CategoryScore[];

  seo: CategoryAnalysis;
  performance: CategoryAnalysis;
  accessibility: CategoryAnalysis;
  mobile: CategoryAnalysis;
  security: CategoryAnalysis;
  content: CategoryAnalysis;

  recommendations: AuditRecommendation[];

  summary: string;

  startedAt?: string | null;
  errorMessage?: string;
  updatedAt: string;
}

// ==========================================
// Create audit
// ==========================================

export interface CreateAuditRequest {
  url: string;
}

export interface CreatedAudit {
  _id: string;
  url: string;
  domain: string;
  status: AuditStatus;
  progress: number;
  currentStep: string;
  createdAt: string;
}

export interface CreateAuditResponse {
  success: boolean;
  message: string;
  auditId: string;
  audit: CreatedAudit;
}

// ==========================================
// Audit progress
// ==========================================

export interface AuditProgress {
  _id: string;
  domain: string;

  status: AuditStatus;
  progress: number;
  currentStep: string;

  overallScore: number | null;
  healthStatus: HealthStatus;

  startedAt?: string | null;
  completedAt?: string | null;
  duration?: number | null;

  errorMessage?: string;
  isFinished: boolean;
}

export interface AuditProgressResponse {
  success: boolean;
  audit: AuditProgress;
}

// ==========================================
// Pagination
// ==========================================

export interface AuditPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

// ==========================================
// History filters
// ==========================================

export interface AuditFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: AuditStatus | "all";
}

// ==========================================
// History response
// ==========================================

export interface AuditHistoryResponse {
  success: boolean;
  audits: AuditHistoryItem[];
  pagination: AuditPagination;
}

// ==========================================
// Audit details response
// ==========================================

export interface AuditDetailsResponse {
  success: boolean;
  audit: Audit;
}

// ==========================================
// Dashboard statistics
// ==========================================

export interface AuditStats {
  totalAudits: number;
  completedAudits: number;
  partialAudits: number;
  failedAudits: number;
  activeAudits: number;

  totalWebsites: number;

  averageScore: number | null;

  totalIssues: number;
  criticalIssues: number;
  totalRecommendations: number;
}

export interface AuditStatsResponse {
  success: boolean;
  stats: AuditStats;
  recentAudits: AuditHistoryItem[];
}

// ==========================================
// Delete audit response
// ==========================================

export interface DeleteAuditResponse {
  success: boolean;
  message: string;
}

// ==========================================
// API error response
// ==========================================

export interface AuditErrorResponse {
  success: false;
  message: string;
  auditId?: string;
}