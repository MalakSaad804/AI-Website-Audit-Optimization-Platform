require("dotenv").config();

const axios = require("axios");

const testGemini = async () => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error("Gemini API key is missing.");
    }

    console.log("====================================");
    console.log("       GEMINI API CONNECTION");
    console.log("====================================");

    const response = await axios.get(
      "https://generativelanguage.googleapis.com/v1beta/models",
      {
        headers: {
          "x-goog-api-key": apiKey,
        },
        timeout: 30000,
        params: {
          pageSize: 100,
        },
      }
    );

    const models = response.data.models || [];

    const availableModels = models.filter((model) =>
      model.supportedGenerationMethods?.includes(
        "generateContent"
      )
    );

    console.log("Gemini API Connected Successfully!");
    console.log("Total Models:", models.length);
    console.log(
      "Content Generation Models:",
      availableModels.length
    );

    console.log("\nAvailable AI Models:\n");

    availableModels.forEach((model, index) => {
      console.log(`${index + 1}. ${model.name}`);
      console.log(`   Name: ${model.displayName}`);
      console.log("------------------------------------");
    });

    console.log("API Connection Test Passed!");
  } catch (error) {
    console.error("\nGemini API Connection Failed!");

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

testGemini();