require("dotenv").config();

const {
  generateAIContent,
  getAIProviderStatus,
  isAIAvailable,
} = require("./services/aiProviderService");

const testAIProvider = async () => {
  try {
    console.log(
      "===================================="
    );

    console.log(
      "        AI PROVIDER SERVICE"
    );

    console.log(
      "===================================="
    );

    console.log("\nProvider Status:");

    console.log(getAIProviderStatus());

    console.log(
      "\nAI Available:",
      isAIAvailable()
    );

    const prompt = `
Analyze the following sample website audit:

Overall Score: 78/100
SEO: 55/100
Performance: 86/100
Accessibility: 83/100
Mobile: 100/100
Security: 70/100
Content: 100/100

Audit coverage: 56%
Audit status: Partial

Provide:
1. A short executive summary.
2. Three optimization priorities.
3. Practical next steps.
4. Important audit limitations.

Do not invent specific website issues.
    `.trim();

    const result = await generateAIContent(
      prompt,
      {
        temperature: 0.3,
        maxOutputTokens: 2048,
      }
    );

    console.log("\n========== AI RESULT ==========\n");

    console.log(result.content);

    console.log("\n========== METADATA ==========");

    console.log("Success:", result.success);
    console.log("Source:", result.source);
    console.log("Provider:", result.provider);
    console.log("Model:", result.model);
    console.log("Duration:", result.duration, "ms");
    console.log("Finish Reason:", result.finishReason);
    console.log("Token Usage:", result.usage);
    console.log("Generated At:", result.generatedAt);

    console.log(
      "\nAI Provider Service Test Passed!"
    );
  } catch (error) {
    console.error(
      "\nAI Provider Service Test Failed!"
    );

    console.error("Code:", error.code);
    console.error("Message:", error.message);

    process.exitCode = 1;
  }
};

testAIProvider();