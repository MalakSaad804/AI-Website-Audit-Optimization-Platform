const {
  generateAIContent,
  AIProviderError,
} = require("./aiProviderService");

const {
  buildRecommendationPrompt,
} = require("./aiPromptService");

// ==========================================
// CONFIGURATION
// ==========================================

const MAX_RESPONSE_LENGTH = 50000;

// ==========================================
// JSON RESPONSE PARSER
// ==========================================

const parseAIJsonResponse = (content) => {
  if (
    typeof content !== "string" ||
    !content.trim()
  ) {
    throw new AIProviderError(
      "AI returned an empty JSON response.",
      "AI_EMPTY_JSON",
      502
    );
  }

  if (content.length > MAX_RESPONSE_LENGTH) {
    throw new AIProviderError(
      "AI JSON response exceeds the maximum length.",
      "AI_JSON_TOO_LARGE",
      502
    );
  }

  let cleanedContent = content.trim();

  // Support JSON wrapped in Markdown fences

  const fencedMatch = cleanedContent.match(
    /^```(?:json)?\s*([\s\S]*?)\s*```$/i
  );

  if (fencedMatch) {
    cleanedContent = fencedMatch[1].trim();
  }

  let parsed;

  try {
    parsed = JSON.parse(cleanedContent);
  } catch {
    throw new AIProviderError(
      "AI returned invalid JSON.",
      "AI_INVALID_JSON",
      502
    );
  }

  if (
    !parsed ||
    typeof parsed !== "object" ||
    Array.isArray(parsed)
  ) {
    throw new AIProviderError(
      "AI response must be a JSON object.",
      "AI_INVALID_JSON_OBJECT",
      502
    );
  }

  return parsed;
};

// ==========================================
// BASIC RESPONSE STRUCTURE VALIDATION
// ==========================================

const validateJsonStructure = (data) => {
  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data)
  ) {
    throw new AIProviderError(
      "Invalid AI response structure.",
      "AI_INVALID_STRUCTURE",
      502
    );
  }

  if (
    typeof data.executiveSummary !== "string" ||
    !data.executiveSummary.trim()
  ) {
    throw new AIProviderError(
      "AI executive summary is missing.",
      "AI_INVALID_SUMMARY",
      502
    );
  }

  if (!Array.isArray(data.recommendations)) {
    throw new AIProviderError(
      "AI recommendations must be an array.",
      "AI_INVALID_RECOMMENDATIONS",
      502
    );
  }

  if (
    !Array.isArray(data.limitations) ||
    !data.limitations.every(
      (item) =>
        typeof item === "string" &&
        item.trim().length > 0
    )
  ) {
    throw new AIProviderError(
      "AI limitations must contain valid text.",
      "AI_INVALID_LIMITATIONS",
      502
    );
  }

  return {
    executiveSummary:
      data.executiveSummary.trim(),

    recommendations:
      data.recommendations,

    limitations:
      data.limitations.map(
        (item) => item.trim()
      ),
  };
};

// ==========================================
// GENERATE STRUCTURED AI RESPONSE
// ==========================================

const generateStructuredAIResponse = async (
  audit
) => {
  const startTime = Date.now();

  // Prepare privacy-filtered prompt

  const promptData =
    buildRecommendationPrompt(audit);

  // Generate AI content

  const response = await generateAIContent(
    promptData.prompt,
    promptData.options
  );

  // Parse JSON response

  const parsed = parseAIJsonResponse(
    response.content
  );

  // Validate basic structure

  const data = validateJsonStructure(
    parsed
  );

  // Return structured result

  return {
    success: true,

    source: response.source,

    provider: response.provider,

    model: response.model,

    promptVersion: promptData.version,

    data,

    evidence: promptData.evidence,

    metadata: {
      evidenceCount:
        promptData.metadata.evidenceCount,

      recommendationLimit:
        promptData.metadata.recommendationLimit,

      recommendationCount:
        data.recommendations.length,

      promptLength:
        promptData.metadata.promptLength,

      finishReason:
        response.finishReason,

      providerDuration:
        response.duration,

      totalDuration:
        Date.now() - startTime,
    },

    usage: response.usage,

    generatedAt: response.generatedAt,
  };
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  parseAIJsonResponse,
  validateJsonStructure,
  generateStructuredAIResponse,
};