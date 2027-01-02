import type {
  AuditCategory,
  AuditStatus,
  CategoryStatus,
  IssuePriority,
} from "./audit";

// ==========================================
// AI Source Types
// ==========================================

export type AISource =
  | "generative_ai"
  | "rule_based";

export type AIProvider =
  | "gemini"
  | "local";

export type AIStrategySource =
  | "ai_enhanced_strategy"
  | "rule_based_strategy";

export type EvaluatedAuditStatus =
  Extract<AuditStatus, "completed" | "partial">;

// ==========================================
// AI Provider Status
// ==========================================

export interface AIProviderStatus {
  enabled: boolean;
  configured: boolean;
  provider: string;
  model: string | null;
  fallbackEnabled: boolean;
}

export interface AICacheStatus {
  version: string;
  storage: string;
  ttlHours: number;
  fallbackTtlMinutes: number;
}

export interface AIFeatures {
  recommendations: boolean;
  intelligentInsights: boolean;
  optimizationStrategy: boolean;
  caching: boolean;
}

export interface AIStatusResponse {
  success: boolean;
  provider: AIProviderStatus;
  cache: AICacheStatus;
  features: AIFeatures;
}

// ==========================================
// AI Usage
// ==========================================

export interface AIUsage {
  inputTokens: number | null;
  outputTokens: number | null;
  totalTokens: number | null;
}

// ==========================================
// AI Supplementary Advice
// ==========================================

export interface AIAdvice {
  title: string;
  explanation: string;
  actionSteps: string[];
  expectedBenefit: string;
  verification: string;
  source: "generative_ai";
  scope: "category_level_advice";
}

// ==========================================
// AI Recommendations
// ==========================================

export interface AIRecommendation {
  evidenceId: string;
  title: string;
  description: string;
  category: AuditCategory;
  priority: IssuePriority;
  evidence: string;
  evidenceStatus: "failed" | "warning";
  source: "audit_check";
  aiEnhanced: boolean;
  aiAdvice: AIAdvice | null;
}

export interface AIRecommendationStats {
  total: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  aiEnhanced: number;
  ruleBased: number;
}

// ==========================================
// Category Insights
// ==========================================

export interface AICategoryInsight {
  category: AuditCategory;
  label: string;
  score: number | null;
  weight: number;
  status: CategoryStatus;
  assessment: string;
  detectedIssues: number;
  notTestedChecks: number;
  improvementPotential: number | null;
}

export interface AIPriorityCategory {
  category: AuditCategory;
  label: string;
  score: number;
  improvementPotential: number;
}

// ==========================================
// Optimization Plan
// ==========================================

export interface AIOptimizationTask {
  evidenceId: string;
  title: string;
  description: string;
  category: AuditCategory;
  priority: IssuePriority;
  aiEnhanced: boolean;
}

export interface AIOptimizationPhase {
  phase: number;
  title: string;
  suggestedTimeline: string;
  totalTasks: number;
  tasks: AIOptimizationTask[];
}

// ==========================================
// Analysis Metadata
// ==========================================

export interface AIAnalysisMetadata {
  evidenceCount: number;
  evidenceAvailable: number;
  evidenceTruncated: boolean;
  aiEnhancedRecommendations: number;
  validationPassed: boolean | null;
  aiUsageKnown: boolean;
  providerDuration: number | null;
  totalDuration: number;
}

// ==========================================
// Main AI Analysis
// ==========================================

export interface AIAnalysis {
  success: boolean;
  serviceVersion: string;
  source: AISource;
  provider: AIProvider;
  model: string | null;
  fallbackUsed: boolean;
  fallbackReason: string | null;
  aiAttempted: boolean;

  overallScore: number;
  auditStatus: EvaluatedAuditStatus;
  coverage: number | null;

  executiveSummary: string;
  aiSummary: string | null;

  categoryInsights: AICategoryInsight[];
  priorities: AIPriorityCategory[];

  recommendations: AIRecommendation[];
  totalRecommendations: number;
  recommendationStats: AIRecommendationStats;

  optimizationPlan: AIOptimizationPhase[];
  limitations: string[];

  metadata: AIAnalysisMetadata;
  usage: AIUsage;
  generatedAt: string;
}

// ==========================================
// Website Strengths
// ==========================================

export interface AIStrength {
  category: AuditCategory;
  label: string;
  score: number;
  status: CategoryStatus;
  title: string;
  description: string;
  requiresVerification: boolean;
}

// ==========================================
// Website Weaknesses
// ==========================================

export interface AIWeakness {
  category: AuditCategory;
  label: string;
  score: number;
  detectedIssues: number;
  title: string;
  description: string;
  priority: IssuePriority;
  improvementPotential: number;
}

// ==========================================
// Improvement Opportunities
// ==========================================

export interface AIOpportunity {
  rank: number;
  category: AuditCategory;
  label: string;
  currentScore: number;
  categoryWeight: number;
  weightedScoreGap: number;
  detectedIssues: number;
  description: string;
  guaranteedImprovement: boolean;
}

// ==========================================
// Priority Findings
// ==========================================

export interface AIPriorityFinding {
  title: string;
  category: AuditCategory;
  priority: IssuePriority;
  evidence: string;
  evidenceStatus: "failed" | "warning";
  recommendedAction: string;
  source: "audit_check";
}

// ==========================================
// Coverage Assessment
// ==========================================

export interface AICoverageAssessment {
  coverage: number | null;
  level: string;
  totalChecks: number | null;
  testedChecks: number | null;
  notTestedChecks: number | null;
  auditStatus: EvaluatedAuditStatus;
  isPartial: boolean;
  description: string;
  limitation: string;
}

// ==========================================
// Business Impact
// ==========================================

export interface AIBusinessImpact {
  category: AuditCategory;
  label: string;
  area: string;
  potentialImpact: string;
  detectedIssues: number;
  score: number | null;
  impactType: "potential";
  verifiedBusinessLoss: boolean;
}

// ==========================================
// Verification Requirements
// ==========================================

export interface AIVerificationNeed {
  category: AuditCategory;
  label: string;
  status: CategoryStatus;
  notTestedChecks: number;
  recommendedAction: string;
}

export interface AINextAction {
  order: number;
  title: string;
  description: string;
  priority: IssuePriority;
}

// ==========================================
// Insight Statistics
// ==========================================

export interface AIInsightStatistics {
  totalStrengths: number;
  totalWeaknesses: number;
  totalOpportunities: number;
  totalPriorityFindings: number;
  totalBusinessImpacts: number;
  categoriesRequiringVerification: number;
}

// ==========================================
// Intelligent Insights
// ==========================================

export interface AIInsights {
  success: boolean;
  version: string;
  source: "rule_based_insights";

  overallScore: number;
  auditStatus: EvaluatedAuditStatus;

  strengths: AIStrength[];
  weaknesses: AIWeakness[];
  opportunities: AIOpportunity[];
  priorityFindings: AIPriorityFinding[];

  coverageAssessment: AICoverageAssessment;

  businessImpacts: AIBusinessImpact[];
  verificationNeeds: AIVerificationNeed[];
  nextActions: AINextAction[];

  statistics: AIInsightStatistics;

  limitations: string[];
  duration: number;
  generatedAt: string;
}

// ==========================================
// Strategy Tasks
// ==========================================

export interface AIStrategyTask {
  taskId: string;
  evidenceId?: string;

  title: string;
  category: AuditCategory | "general";
  priority: IssuePriority;

  finding?: string;
  evidenceStatus?: "failed" | "warning";

  objective: string;
  responsibleRole: string;

  status: "pending";

  source:
    | "audit_check"
    | "rule_based_insights";

  aiEnhanced: boolean;

  implementationSteps?: string[];

  supplementaryAIAdvice?: {
    explanation: string;
    actionSteps: string[];
    expectedBenefit: string;
    verification: string;
    source: "generative_ai";
    requiresHumanReview: boolean;
  } | null;

  verification?: {
    method: string;
    description: string;
    status: "not_verified";
  };

  notTestedChecks?: number;

  expectedOutcome?: string;
  guaranteedImprovement?: boolean;
}

// ==========================================
// Strategy Phases
// ==========================================

export interface AIStrategyPhase {
  phase: number;
  title: string;
  suggestedTimeline: string;

  status:
    | "pending"
    | "not_required";

  totalTasks: number;
  completedTasks: number;
  tasks: AIStrategyTask[];
}

// ==========================================
// Strategy Statistics
// ==========================================

export interface AIStrategyStatistics {
  totalPhases: number;
  implementationTasks: number;
  verificationTasks: number;
  totalTasks: number;

  criticalTasks: number;
  highPriorityTasks: number;
  mediumPriorityTasks: number;
  lowPriorityTasks: number;

  aiEnhancedTasks: number;
  completedTasks: number;
  progress: number;
}

// ==========================================
// Strategy Success Criteria
// ==========================================

export interface AISuccessCriteria {
  baselineScore: number;
  baselineCoverage: number | null;

  criteria: {
    title: string;
    measurement: string;
  }[];

  guaranteedScoreIncrease: boolean;
}

// ==========================================
// Optimization Strategy
// ==========================================

export interface AIStrategy {
  success: boolean;
  version: string;

  source: AIStrategySource;
  recommendationSource: AISource;

  provider: AIProvider;
  model: string | null;
  fallbackUsed: boolean;

  overallScore: number;
  auditStatus: EvaluatedAuditStatus;
  coverage: number | null;

  objective: string;
  executiveSummary: string;

  strengths: AIStrength[];
  weaknesses: AIWeakness[];
  opportunities: AIOpportunity[];
  businessImpacts: AIBusinessImpact[];

  phases: AIStrategyPhase[];

  statistics: AIStrategyStatistics;
  successCriteria: AISuccessCriteria;

  limitations: string[];

  metadata: {
    strategyDuration: number;
    additionalAIRequests: number;
  };

  generatedAt: string;
}

// ==========================================
// Cache Information
// ==========================================

export interface AICacheInformation {
  version: string;
  hit: boolean;
  generationDuration: number;
}

// ==========================================
// AI Analysis API Response
// ==========================================

export interface AIAnalysisResponse {
  success: boolean;
  cached: boolean;
  auditId: string;

  source: AISource;
  provider: AIProvider;
  model: string | null;

  fallbackUsed: boolean;
  fallbackReason: string | null;

  analysis: AIAnalysis;
  usage: AIUsage;

  generatedAt: string;
  expiresAt: string;

  cache: AICacheInformation;
}

// ==========================================
// AI Generation API Response
// ==========================================

export interface AIGenerationResponse
  extends AIAnalysisResponse {
  message: string;
  insights: AIInsights;
  strategy: AIStrategy;
}

// ==========================================
// Insights API Response
// ==========================================

export interface AIInsightsResponse {
  success: boolean;
  cached: boolean;
  auditId: string;

  source: "rule_based_insights";

  insights: AIInsights;
  generatedAt: string;
}

// ==========================================
// Strategy API Response
// ==========================================

export interface AIStrategyResponse {
  success: boolean;
  cached: boolean;
  auditId: string;

  source: AIStrategySource;
  recommendationSource: AISource;

  provider: AIProvider;
  model: string | null;
  fallbackUsed: boolean;
  fallbackReason: string | null;

  strategy: AIStrategy;

  generatedAt: string;
  expiresAt: string;
}

// ==========================================
// AI API Error
// ==========================================

export interface AIErrorResponse {
  success: false;
  message: string;
  code?: string;
}

// ==========================================
// Frontend UI Types
// ==========================================

export type AIAssistantTab =
  | "overview"
  | "recommendations"
  | "insights"
  | "strategy";

export type AIPriorityFilter =
  | "all"
  | IssuePriority;

export type AICategoryFilter =
  | "all"
  | AuditCategory;

export type AIRequestStatus =
  | "idle"
  | "loading"
  | "generating"
  | "success"
  | "error";

export interface AIAssistantData {
  analysis: AIAnalysis;
  insights: AIInsights;
  strategy: AIStrategy;

  cached: boolean;
  generatedAt: string;
  expiresAt: string;
}