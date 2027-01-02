require("dotenv").config();

const assert = require("node:assert/strict");
const axios = require("axios");

const {
  generateAIContent,
  getAIProviderStatus,
  isAIAvailable,
  AIProviderError,
} = require("./services/aiProviderService");

// ==========================================
// TEST STATISTICS
// ==========================================

let passed = 0;
let failed = 0;

// ==========================================
// TEST RUNNER
// ==========================================

const runTest = async (name, callback) => {
  try {
    await callback();

    passed++;

    console.log(`[PASS] ${name}`);
  } catch (error) {
    failed++;

    console.error(`[FAIL] ${name}`);
    console.error("Reason:", error.message);
  }
};

// ==========================================
// TEMPORARY ENVIRONMENT CONFIGURATION
// ==========================================

const withEnvironment = async (
  changes,
  callback
) => {
  const original = {};

  for (const key of Object.keys(changes)) {
    original[key] = process.env[key];

    if (changes[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = changes[key];
    }
  }

  try {
    await callback();
  } finally {
    for (const key of Object.keys(original)) {
      if (original[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = original[key];
      }
    }
  }
};

// ==========================================
// MOCK AI RESPONSE
// ==========================================

const withMockResponse = async (
  mockHandler,
  callback
) => {
  const originalPost = axios.post;

  axios.post = mockHandler;

  try {
    await callback();
  } finally {
    axios.post = originalPost;
  }
};

// ==========================================
// EXPECT AI ERROR
// ==========================================

const expectAIError = async (
  callback,
  expectedCode
) => {
  await assert.rejects(callback, (error) => {
    assert.ok(error instanceof AIProviderError);

    assert.equal(
      error.code,
      expectedCode
    );

    return true;
  });
};

// ==========================================
// MAIN VALIDATION TESTS
// ==========================================

const runValidationTests = async () => {
  console.log("====================================");
  console.log("       AI VALIDATION TESTS");
  console.log("====================================\n");

  // Prevent accidental real API requests
  const originalPost = axios.post;

  axios.post = async () => {
    throw new Error(
      "Unexpected external API request."
    );
  };

  try {
    await withEnvironment(
      {
        AI_ENABLED: "true",
        AI_PROVIDER: "gemini",
        GEMINI_API_KEY: "mock-test-key",
        GEMINI_MODEL: "gemini-3.5-flash-lite",
        AI_FALLBACK_ENABLED: "true",
      },

      async () => {
        // TEST 1
        await runTest(
          "Provider configuration",
          async () => {
            assert.equal(
              isAIAvailable(),
              true
            );
          }
        );

        // TEST 2
        await runTest(
          "Empty prompt rejected",
          async () => {
            await expectAIError(
              () => generateAIContent(""),
              "INVALID_PROMPT"
            );
          }
        );

        // TEST 3
        await runTest(
          "Invalid prompt type rejected",
          async () => {
            await expectAIError(
              () => generateAIContent(12345),
              "INVALID_PROMPT"
            );
          }
        );

        // TEST 4
        await runTest(
          "Oversized prompt rejected",
          async () => {
            await expectAIError(
              () =>
                generateAIContent(
                  "a".repeat(30001)
                ),
              "PROMPT_TOO_LONG"
            );
          }
        );

        // TEST 5
        await runTest(
          "Disabled AI provider",
          async () => {
            await withEnvironment(
              { AI_ENABLED: "false" },

              async () => {
                assert.equal(
                  isAIAvailable(),
                  false
                );

                await expectAIError(
                  () =>
                    generateAIContent(
                      "Test prompt"
                    ),
                  "AI_NOT_AVAILABLE"
                );
              }
            );
          }
        );

        // TEST 6
        await runTest(
          "Missing API key",
          async () => {
            await withEnvironment(
              { GEMINI_API_KEY: "" },

              async () => {
                assert.equal(
                  isAIAvailable(),
                  false
                );

                await expectAIError(
                  () =>
                    generateAIContent(
                      "Test prompt"
                    ),
                  "AI_NOT_AVAILABLE"
                );
              }
            );
          }
        );

        // TEST 7
        await runTest(
          "Invalid model configuration",
          async () => {
            await withEnvironment(
              { GEMINI_MODEL: "../invalid" },

              async () => {
                assert.equal(
                  isAIAvailable(),
                  false
                );
              }
            );
          }
        );

        // TEST 8
        await runTest(
          "API key hidden from provider status",
          async () => {
            const status =
              getAIProviderStatus();

            assert.equal(
              Object.hasOwn(status, "apiKey"),
              false
            );

            assert.equal(
              JSON.stringify(status).includes(
                process.env.GEMINI_API_KEY
              ),
              false
            );
          }
        );

        // TEST 9
        await runTest(
          "Fallback configuration available",
          async () => {
            assert.equal(
              getAIProviderStatus()
                .fallbackEnabled,
              true
            );
          }
        );

        // TEST 10
        await runTest(
          "Successful AI response validation",
          async () => {
            await withMockResponse(
              async () => ({
                data: {
                  candidates: [
                    {
                      finishReason: "STOP",

                      content: {
                        parts: [
                          {
                            thought: true,
                            text: "Hidden reasoning",
                          },
                          {
                            text: "Valid AI response",
                          },
                        ],
                      },
                    },
                  ],

                  usageMetadata: {
                    promptTokenCount: 10,
                    candidatesTokenCount: 5,
                    totalTokenCount: 15,
                  },
                },
              }),

              async () => {
                const result =
                  await generateAIContent(
                    "Test prompt"
                  );

                assert.equal(
                  result.success,
                  true
                );

                assert.equal(
                  result.content,
                  "Valid AI response"
                );

                assert.equal(
                  result.source,
                  "generative_ai"
                );

                assert.equal(
                  result.usage.totalTokens,
                  15
                );
              }
            );
          }
        );

        // TEST 11
        await runTest(
          "Empty AI response rejected",
          async () => {
            await withMockResponse(
              async () => ({
                data: {
                  candidates: [
                    {
                      finishReason: "STOP",
                      content: {
                        parts: [{ text: "" }],
                      },
                    },
                  ],
                },
              }),

              async () => {
                await expectAIError(
                  () =>
                    generateAIContent(
                      "Test prompt"
                    ),
                  "AI_EMPTY_RESPONSE"
                );
              }
            );
          }
        );

        // TEST 12
        await runTest(
          "Incomplete AI response rejected",
          async () => {
            await withMockResponse(
              async () => ({
                data: {
                  candidates: [
                    {
                      finishReason: "MAX_TOKENS",
                    },
                  ],
                },
              }),

              async () => {
                await expectAIError(
                  () =>
                    generateAIContent(
                      "Test prompt"
                    ),
                  "AI_INCOMPLETE_RESPONSE"
                );
              }
            );
          }
        );

        // TEST 13
        await runTest(
          "Blocked AI prompt handled",
          async () => {
            await withMockResponse(
              async () => ({
                data: {
                  promptFeedback: {
                    blockReason: "SAFETY",
                  },
                },
              }),

              async () => {
                await expectAIError(
                  () =>
                    generateAIContent(
                      "Test prompt"
                    ),
                  "AI_PROMPT_BLOCKED"
                );
              }
            );
          }
        );

        // TEST 14-17
        const providerErrors = [
          [429, "AI_RATE_LIMIT"],
          [403, "AI_AUTH_ERROR"],
          [404, "AI_MODEL_NOT_FOUND"],
          [500, "AI_PROVIDER_ERROR"],
        ];

        for (const [
          status,
          expectedCode,
        ] of providerErrors) {
          await runTest(
            `HTTP ${status} error handled`,

            async () => {
              await withMockResponse(
                async () => {
                  const error = new Error(
                    "Mock provider error"
                  );

                  error.response = { status };

                  throw error;
                },

                async () => {
                  await expectAIError(
                    () =>
                      generateAIContent(
                        "Test prompt"
                      ),
                    expectedCode
                  );
                }
              );
            }
          );
        }

        // TEST 18
        await runTest(
          "AI timeout handled",
          async () => {
            await withMockResponse(
              async () => {
                const error = new Error(
                  "Request timed out"
                );

                error.code = "ECONNABORTED";

                throw error;
              },

              async () => {
                await expectAIError(
                  () =>
                    generateAIContent(
                      "Test prompt"
                    ),
                  "AI_TIMEOUT"
                );
              }
            );
          }
        );
      }
    );
  } finally {
    axios.post = originalPost;
  }

  // ========================================
  // FINAL TEST SUMMARY
  // ========================================

  console.log("\n====================================");
  console.log("          TEST SUMMARY");
  console.log("====================================");

  console.log("Total Tests:", passed + failed);
  console.log("Passed:", passed);
  console.log("Failed:", failed);

  if (failed === 0) {
    console.log(
      "\nAll AI Validation Tests Passed!"
    );
  } else {
    process.exitCode = 1;
  }
};

runValidationTests().catch((error) => {
  console.error("Test runner failed:", error.message);
  process.exitCode = 1;
});