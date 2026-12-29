const dns = require("node:dns").promises;
const ipaddr = require("ipaddr.js");

function validationError(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

// Check whether an IP is publicly routable
function isPublicIP(address) {
  try {
    const parsed = ipaddr.process(address);

    return parsed.range() === "unicast";
  } catch {
    return false;
  }
}

// Normalize website URL
function normalizeUrl(input) {
  if (
    typeof input !== "string" ||
    !input.trim() ||
    input.length > 2048
  ) {
    throw validationError("Valid website URL is required!");
  }

  let value = input.trim();

  if (/[\s\\]/.test(value)) {
    throw validationError("Invalid URL characters!");
  }

  if (!/^[a-z][a-z0-9+.-]*:/i.test(value)) {
    value = `https://${value}`;
  }

  let url;

  try {
    url = new URL(value);
  } catch {
    throw validationError("Invalid website URL!");
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    throw validationError("Only HTTP and HTTPS are allowed!");
  }

  if (url.username || url.password) {
    throw validationError("URL credentials are not allowed!");
  }

  if (url.port) {
    throw validationError("Non-standard ports are not allowed!");
  }

  url.hash = "";

  return url;
}

// Validate hostname and resolve public IP addresses
async function validateWebsiteUrl(input) {
  const url = normalizeUrl(input);

  const hostname = url.hostname
    .replace(/^\[|\]$/g, "")
    .replace(/\.$/, "")
    .toLowerCase();

  const blockedSuffixes = [
    ".localhost",
    ".local",
    ".internal",
    ".lan",
    ".home",
    ".test",
    ".invalid",
    ".onion",
  ];

  if (
    hostname === "localhost" ||
    blockedSuffixes.some((suffix) =>
      hostname.endsWith(suffix)
    )
  ) {
    throw validationError("Internal websites are not allowed!");
  }

  let addresses;

  if (ipaddr.isValid(hostname)) {
    addresses = [
      {
        address: hostname,
        family:
          ipaddr.parse(hostname).kind() === "ipv4"
            ? 4
            : 6,
      },
    ];
  } else {
    if (!hostname.includes(".")) {
      throw validationError("Public domain name is required!");
    }

    try {
      addresses = await dns.lookup(hostname, {
        all: true,
        verbatim: true,
      });
    } catch {
      throw validationError("Website domain could not be resolved!");
    }
  }

  if (
    !addresses.length ||
    addresses.some(
      (record) => !isPublicIP(record.address)
    )
  ) {
    throw validationError(
      "Private or restricted IP addresses are not allowed!"
    );
  }

  return {
    url: url.href,
    domain: hostname,
    addresses,
  };
}

module.exports = {
  normalizeUrl,
  isPublicIP,
  validateWebsiteUrl,
};