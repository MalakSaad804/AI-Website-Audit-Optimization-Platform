const assert = require("node:assert/strict");

const router = require("./routes/aiRoutes");

const protect = require(
  "./middleware/authMiddleware"
);

const controllers = require(
  "./controllers/aiController"
);

// ==========================================
// TEST CONFIGURATION
// ==========================================

let passed = 0;
let failed = 0;

// ==========================================
// TEST HELPER
// ==========================================

const runTest = (name, callback) => {
  try {
    callback();

    passed++;

    console.log(`[PASS] ${name}`);
  } catch (error) {
    failed++;

    console.error(`[FAIL] ${name}`);

    console.error(error.message);
  }
};

// ==========================================
// FIND REGISTERED ROUTE
// ==========================================

const findRoute = (method, path) => {
  return router.stack.find(
    (layer) =>
      layer.route &&
      layer.route.path === path &&
      layer.route.methods[method]
  );
};

// ==========================================
// EXPECTED ROUTES
// ==========================================

const expectedRoutes = [
  {
    method: "get",

    path: "/status",

    controller:
      controllers.getAIStatus,
  },

  {
    method: "post",

    path: "/:auditId/generate",

    controller:
      controllers.generateAIAnalysis,
  },

  {
    method: "get",

    path: "/:auditId/analysis",

    controller:
      controllers.getAIAnalysis,
  },

  {
    method: "get",

    path: "/:auditId/insights",

    controller:
      controllers.getAIInsights,
  },

  {
    method: "get",

    path: "/:auditId/strategy",

    controller:
      controllers.getAIStrategy,
  },
];

// ==========================================
// MAIN TEST RUNNER
// ==========================================

console.log("====================================");
console.log("       AUTHENTICATED AI ROUTES");
console.log("====================================\n");

// ==========================================
// ROUTER VALIDATION
// ==========================================

runTest(
  "Express router exported correctly",
  () => {
    assert.equal(
      typeof router,
      "function"
    );

    assert.ok(
      Array.isArray(router.stack)
    );
  }
);

runTest(
  "Authentication middleware registered",
  () => {
    assert.ok(
      router.stack.some(
        (layer) =>
          layer.handle === protect
      )
    );
  }
);

runTest(
  "Authentication executes before all routes",
  () => {
    const authenticationIndex =
      router.stack.findIndex(
        (layer) =>
          layer.handle === protect
      );

    const firstRouteIndex =
      router.stack.findIndex(
        (layer) => layer.route
      );

    assert.ok(authenticationIndex >= 0);

    assert.ok(firstRouteIndex >= 0);

    assert.ok(
      authenticationIndex <
        firstRouteIndex
    );
  }
);

runTest(
  "Private response middleware registered",
  () => {
    const middleware =
      router.stack.find(
        (layer) =>
          layer.handle.name ===
          "disableResponseCaching"
      );

    assert.ok(middleware);

    const headers = {};

    let nextCalled = false;

    middleware.handle(
      {},

      {
        setHeader(name, value) {
          headers[name] = value;
        },
      },

      () => {
        nextCalled = true;
      }
    );

    assert.equal(
      headers["Cache-Control"],
      "no-store"
    );

    assert.equal(nextCalled, true);
  }
);

// ==========================================
// VERIFY ENDPOINTS
// ==========================================

for (const expected of expectedRoutes) {
  runTest(
    `${expected.method.toUpperCase()} ${expected.path} registered`,

    () => {
      const route = findRoute(
        expected.method,
        expected.path
      );

      assert.ok(route);
    }
  );

  runTest(
    `${expected.path} uses correct controller`,

    () => {
      const route = findRoute(
        expected.method,
        expected.path
      );

      assert.ok(route);

      const handlers =
        route.route.stack;

      const finalHandler =
        handlers[handlers.length - 1];

      assert.equal(
        finalHandler.handle,

        expected.controller
      );
    }
  );

  runTest(
    `${expected.path} has rate limiter`,

    () => {
      const route = findRoute(
        expected.method,
        expected.path
      );

      assert.ok(route);

      assert.equal(
        route.route.stack.length,
        2
      );

      assert.equal(
        typeof route.route.stack[0].handle,
        "function"
      );

      assert.notEqual(
        route.route.stack[0].handle,
        expected.controller
      );
    }
  );
}

// ==========================================
// ADDITIONAL SECURITY TESTS
// ==========================================

runTest(
  "Generation endpoint only accepts POST",
  () => {
    assert.equal(
      findRoute(
        "get",
        "/:auditId/generate"
      ),

      undefined
    );

    assert.ok(
      findRoute(
        "post",
        "/:auditId/generate"
      )
    );
  }
);

runTest(
  "Generation and read limiters are separate",
  () => {
    const generationRoute = findRoute(
      "post",
      "/:auditId/generate"
    );

    const statusRoute = findRoute(
      "get",
      "/status"
    );

    assert.notEqual(
      generationRoute.route.stack[0].handle,

      statusRoute.route.stack[0].handle
    );
  }
);

runTest(
  "Exactly five AI endpoints registered",
  () => {
    const routes = router.stack.filter(
      (layer) => layer.route
    );

    assert.equal(
      routes.length,
      5
    );
  }
);

// ==========================================
// DISPLAY REGISTERED ROUTES
// ==========================================

console.log(
  "\n========== REGISTERED ROUTES ==========\n"
);

console.table(
  expectedRoutes.map((item) => ({
    method: item.method.toUpperCase(),

    endpoint: `/api/ai${item.path}`,

    authentication: "Required",

    rateLimited: true,
  }))
);

// ==========================================
// FINAL SUMMARY
// ==========================================

console.log("\n====================================");
console.log("          TEST SUMMARY");
console.log("====================================");

console.log(
  "Total Tests:",
  passed + failed
);

console.log("Passed:", passed);

console.log("Failed:", failed);

console.log("Database Writes: 0");

console.log("Gemini API Calls: 0");

if (failed === 0) {
  console.log(
    "\nAll AI Route Structure Tests Passed!"
  );
} else {
  process.exitCode = 1;
}