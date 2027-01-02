require("dotenv").config();

const axios = require("axios");

const testGeminiGeneration = async () => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL;

    if (!apiKey || !model) {
      throw new Error(
        "Gemini API key or model is missing."
      );
    }

    console.log("====================================");
    console.log("       GEMINI AI GENERATION");
    console.log("====================================");

    console.log("AI Model:", model);

    const endpoint =
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

    const startTime = Date.now();

    const response = await axios.post(
      endpoint,
      {
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `
You are a website optimization assistant.

A website has the following audit scores:

SEO: 55/100
Performance: 86/100
Accessibility: 83/100
Mobile: 100/100
Security: 70/100
Content: 100/100

Provide three practical recommendations
to improve this website.

Do not invent specific technical issues.
Explain what should be checked first.
Keep your answer short and professional.
                `.trim(),
              },
            ],
          },
        ],

        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 1024,
        },
      },
      {
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },

        timeout: 30000,
      }
    );

    const duration = Date.now() - startTime;

    const candidate = response.data.candidates?.[0];

    const result = candidate?.content?.parts
      ?.filter((part) => !part.thought)
      .map((part) => part.text || "")
      .join("\n")
      .trim();

    if (!result) {
      throw new Error(
        "Gemini returned an empty response."
      );
    }

    console.log("\nAI Response Generated Successfully!");

    console.log("\n========== AI RESPONSE ==========\n");

    console.log(result);

    console.log("\n========== STATISTICS ==========");

    console.log("Model:", model);
    console.log("Response Time:", duration, "ms");
    console.log("Finish Reason:", candidate?.finishReason);

    console.log(
      "Input Tokens:",
      response.data.usageMetadata?.promptTokenCount ?? "N/A"
    );

    console.log(
      "Output Tokens:",
      response.data.usageMetadata?.candidatesTokenCount ?? "N/A"
    );

    console.log(
      "Total Tokens:",
      response.data.usageMetadata?.totalTokenCount ?? "N/A"
    );

    console.log("\nAI Generation Test Passed!");

  } catch (error) {
    console.error("\nAI Generation Test Failed!");

    console.error(
      "Status:",
      error.response?.status || "Unknown"
    );

    console.error(
      "Message:",
      error.response?.data?.error?.message ||
        error.message
    );

    process.exitCode = 1;
  }
};

testGeminiGeneration();