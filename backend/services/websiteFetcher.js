const axios = require("axios");
const http = require("node:http");
const https = require("node:https");
const { performance } = require("node:perf_hooks");

const {
  validateWebsiteUrl,
} = require("../validators/urlValidator");

const MAX_REDIRECTS = 5;
const MAX_RESPONSE_SIZE = 5 * 1024 * 1024;
const REQUEST_TIMEOUT = 15000;
const TOTAL_TIMEOUT = 45000;

const REDIRECT_CODES = [
  301,
  302,
  303,
  307,
  308,
];

function createError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

// Pin connections to previously validated IP addresses
function createPinnedLookup(addresses) {
  return (hostname, options, callback) => {
    const family =
      typeof options === "number"
        ? options
        : options?.family;

    const records = addresses.filter(
      (record) =>
        !family || record.family === family
    );

    if (!records.length) {
      const error = new Error(
        "No validated IP address available!"
      );

      error.code = "ENOTFOUND";

      return callback(error);
    }

    if (options?.all) {
      return callback(null, records);
    }

    return callback(
      null,
      records[0].address,
      records[0].family
    );
  };
}

async function fetchWebsite(input) {
  const startTime = performance.now();

  let currentUrl = input;

  const redirects = [];

  const signal = AbortSignal.timeout(TOTAL_TIMEOUT);

  for (
    let attempt = 0;
    attempt <= MAX_REDIRECTS;
    attempt++
  ) {
    if (signal.aborted) {
      throw createError("Website request timed out!", 504);
    }

    // Validate every redirect destination
    const validated =
      await validateWebsiteUrl(currentUrl);

    const lookup = createPinnedLookup(
      validated.addresses
    );

    const httpAgent = new http.Agent({
      lookup,
      keepAlive: false,
    });

    const httpsAgent = new https.Agent({
      lookup,
      keepAlive: false,
      rejectUnauthorized: true,
    });

    let response;

    const requestStart = performance.now();

    try {
      response = await axios.get(validated.url, {
        timeout: REQUEST_TIMEOUT,
        signal,

        maxRedirects: 0,

        maxContentLength: MAX_RESPONSE_SIZE,
        maxBodyLength: MAX_RESPONSE_SIZE,

        responseType: "arraybuffer",

        httpAgent,
        httpsAgent,

        proxy: false,

        validateStatus: () => true,

        headers: {
          "User-Agent": "AuditAI/1.0 Website Auditor",

          Accept:
            "text/html,application/xhtml+xml",

          "Accept-Language": "en-US,en;q=0.9",
        },
      });
    } catch (error) {
      if (
        signal.aborted ||
        error.code === "ECONNABORTED" ||
        error.code === "ETIMEDOUT"
      ) {
        throw createError(
          "Website request timed out!",
          504
        );
      }

      throw createError(
        "Unable to fetch the website!",
        502
      );
    } finally {
      httpAgent.destroy();
      httpsAgent.destroy();
    }

    const responseTime = Math.round(
      performance.now() - requestStart
    );

    // Handle redirects manually
    if (REDIRECT_CODES.includes(response.status)) {
      const location = response.headers.location;

      if (!location) {
        throw createError(
          "Website returned an invalid redirect!"
        );
      }

      if (attempt === MAX_REDIRECTS) {
        throw createError(
          "Too many website redirects!"
        );
      }

      let nextUrl;

      try {
        nextUrl = new URL(
          location,
          validated.url
        ).href;
      } catch {
        throw createError(
          "Invalid redirect destination!"
        );
      }

      redirects.push({
        from: validated.url,
        to: nextUrl,
        status: response.status,
      });

      currentUrl = nextUrl;

      continue;
    }

    // Reject unsuccessful HTTP responses
    if (
      response.status < 200 ||
      response.status >= 300
    ) {
      throw createError(
        `Website returned HTTP ${response.status}!`,
        502
      );
    }

    const contentType =
      response.headers["content-type"] || "";

    if (
      !/^(text\/html|application\/xhtml\+xml)(?:\s*;|$)/i.test(
        contentType
      )
    ) {
      throw createError(
        "URL does not return an HTML website!"
      );
    }

    const body = Buffer.from(response.data);

    return {
      url: validated.url,

      domain: validated.domain,

      statusCode: response.status,

      headers: response.headers,

      html: body.toString("utf8"),

      pageSize: body.length,

      responseTime,

      totalTime: Math.round(
        performance.now() - startTime
      ),

      redirects,

      isHTTPS:
        new URL(validated.url).protocol === "https:",
    };
  }

  throw createError("Website fetching failed!", 502);
}

module.exports = {
  fetchWebsite,
};