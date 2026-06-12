import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const SECRET_PATTERNS = [
  /PRIVATE_KEY\s*=/i,
  /WALLET_PRIVATE_KEY/i,
  /MNEMONIC\s*=/i,
  /SEED_PHRASE\s*=/i
];

export async function main(argv) {
  const [command, target, ...rest] = argv;

  if (!command || command === "help" || command === "--help" || command === "-h") {
    printHelp();
    return;
  }

  if (command !== "inspect") {
    throw new Error(`Unknown command: ${command}`);
  }

  if (!target) {
    throw new Error("Missing target path or URL.");
  }

  const options = parseOptions(rest);
  const report = await inspectBoundary(target, options);

  if (options.out) {
    writeReports(report, path.resolve(options.out));
  }

  if (options.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(markdownReport(report));
  }

  if (!report.ok) {
    process.exitCode = 1;
  }
}

export function parseOptions(args) {
  const options = {};
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--json") {
      options.json = true;
      continue;
    }
    if (arg === "--out") {
      const value = args[index + 1];
      if (!value) throw new Error("Missing value for --out");
      options.out = value;
      index += 1;
      continue;
    }
    throw new Error(`Unknown option: ${arg}`);
  }
  return options;
}

export async function inspectBoundary(target) {
  const findings = [];
  const source = isUrl(target) ? await loadRemoteTarget(target, findings) : loadLocalTarget(path.resolve(target), findings);

  checkManifest(source.manifest, findings);
  checkListing(source.listing, findings);
  checkSample(source.sample, findings);
  checkChallenge(source.challenge, findings);
  checkDecodedPaymentRequirement(source.challenge, findings);

  const errors = findings.filter((finding) => finding.severity === "error").length;
  const warnings = findings.filter((finding) => finding.severity === "warning").length;
  const info = findings.filter((finding) => finding.severity === "info").length;

  return {
    schema_version: "x402-boundary.report.v1",
    ok: errors === 0,
    target,
    mode: source.mode,
    no_spend: true,
    summary: { errors, warnings, info },
    observed: source.observed,
    findings
  };
}

function loadLocalTarget(targetPath, findings) {
  const root = normalizeLocalX402Root(targetPath);
  const manifestPath = firstExisting([
    path.join(root, ".well-known/x402.json"),
    path.join(root, "x402/.well-known/x402.json")
  ]);

  const manifest = readJson(manifestPath, findings, "manifest");
  const manifestDir = manifestPath ? path.dirname(manifestPath) : root;

  const listingPath = resolveManifestPath(root, manifestDir, manifest?.listing_url, ["listing.json", "x402/listing.json"]);
  const samplePath = resolveManifestPath(root, manifestDir, manifest?.sample_url, ["sample.json", "x402/sample.json"]);
  const challengePath = resolveManifestPath(root, manifestDir, manifest?.challenge_url, ["challenge.json", "x402/challenge.json"]);

  checkLocalSecrets(root, findings);

  return {
    mode: "local",
    manifest,
    listing: readJson(listingPath, findings, "listing"),
    sample: readJson(samplePath, findings, "sample"),
    challenge: readJson(challengePath, findings, "challenge"),
    observed: {
      manifest_path: manifestPath || null,
      listing_path: listingPath || null,
      sample_path: samplePath || null,
      challenge_path: challengePath || null
    }
  };
}

async function loadRemoteTarget(targetUrl, findings) {
  const base = new URL(targetUrl);
  const observed = {};
  const manifestUrl = new URL("/.well-known/x402.json", base);
  const manifestResult = await fetchJson(manifestUrl, findings, "manifest");
  const manifest = manifestResult.body;
  observed.manifest_url = manifestUrl.toString();
  observed.manifest_status = manifestResult.status;

  const listingUrl = manifest?.listing_url ? new URL(manifest.listing_url, manifestUrl) : new URL("/listing.json", base);
  const sampleUrl = manifest?.sample_url ? new URL(manifest.sample_url, manifestUrl) : new URL("/sample.json", base);
  const challengeUrl = manifest?.challenge_url ? new URL(manifest.challenge_url, manifestUrl) : new URL("/challenge", base);

  const listingResult = await fetchJson(listingUrl, findings, "listing");
  const sampleResult = await fetchJson(sampleUrl, findings, "sample");
  const challengeResult = await fetchJson(challengeUrl, findings, "challenge");

  observed.listing_url = listingUrl.toString();
  observed.listing_status = listingResult.status;
  observed.sample_url = sampleUrl.toString();
  observed.sample_status = sampleResult.status;
  observed.challenge_url = challengeUrl.toString();
  observed.challenge_status = challengeResult.status;

  return {
    mode: "remote",
    manifest,
    listing: listingResult.body,
    sample: sampleResult.body,
    challenge: challengeResult.body || {
      status: challengeResult.status,
      headers: challengeResult.headers
    },
    observed
  };
}

function checkManifest(manifest, findings) {
  if (!manifest) {
    add(findings, "error", "manifest.missing", "x402 manifest could not be loaded.");
    return;
  }

  for (const field of ["service_id", "network", "asset", "price", "pay_to"]) {
    if (manifest[field] === undefined) {
      add(findings, "error", "manifest.field_missing", `x402 manifest is missing ${field}.`);
    }
  }

  if (manifest.boundary?.listing_requires_payment !== false) {
    add(findings, "error", "boundary.listing_paid", "Listing endpoint must be no-spend.");
  }
  if (manifest.boundary?.sample_requires_payment !== false) {
    add(findings, "error", "boundary.sample_paid", "Sample endpoint must be no-spend.");
  }
  if (manifest.boundary?.paid_execution_requires_explicit_authorization !== true) {
    add(findings, "error", "boundary.paid_gate_missing", "Paid execution must require explicit caller authorization.");
  }
  if (manifest.boundary?.custody !== false) {
    add(findings, "warning", "boundary.custody_missing", "Manifest should declare custody=false.");
  }
  if (manifest.boundary?.signs_payments !== false) {
    add(findings, "warning", "boundary.signing_missing", "Manifest should declare signs_payments=false.");
  }
}

function checkListing(listing, findings) {
  if (!listing) {
    add(findings, "error", "listing.missing", "Listing could not be loaded.");
    return;
  }
  if (!listing.service_id && !listing.name) {
    add(findings, "warning", "listing.id_missing", "Listing should include service_id or name.");
  }
  if (!listing.claim_boundary && !listing.claimBoundary) {
    add(findings, "warning", "listing.claim_boundary_missing", "Listing should state that discovery is not proof of buyers, revenue, settlement, delivery, or quality.");
  }
}

function checkSample(sample, findings) {
  if (!sample) {
    add(findings, "error", "sample.missing", "Sample could not be loaded.");
    return;
  }
  if (sample.sample_type !== "synthetic" && sample.sampleType !== "synthetic") {
    add(findings, "warning", "sample.synthetic_boundary_missing", "Sample should declare synthetic or otherwise safe provenance.");
  }
}

function checkChallenge(challenge, findings) {
  if (!challenge) {
    add(findings, "error", "challenge.missing", "Unpaid challenge could not be loaded.");
    return;
  }

  const status = challenge.status || challenge.statusCode;
  const paymentRequired = challenge.payment_required === true || challenge.paymentRequired === true;

  if (status !== 402 && !paymentRequired) {
    add(findings, "error", "challenge.not_payment_required", "Unpaid challenge should indicate 402 Payment Required.");
  }

  const hasPaymentFields = ["network", "asset", "amount", "pay_to", "payTo"].some((field) => challenge[field] !== undefined);
  if (!hasPaymentFields && !challenge.payment_requirements && !challenge.paymentRequirements && !challenge.headers) {
    add(findings, "warning", "challenge.requirements_missing", "Challenge should expose payment requirement fields or headers.");
  }
}

function checkDecodedPaymentRequirement(challenge, findings) {
  const encoded = challenge?.payment_requirement || challenge?.paymentRequirement || challenge?.headers?.["x-payment-required"];
  if (!encoded || typeof encoded !== "string") return;

  try {
    const decoded = Buffer.from(encoded, "base64").toString("utf8");
    JSON.parse(decoded);
    add(findings, "info", "challenge.payment_requirement_decoded", "Decoded base64 payment requirement JSON.");
  } catch {
    add(findings, "warning", "challenge.payment_requirement_decode_failed", "Could not decode base64 payment requirement JSON.");
  }
}

async function fetchJson(url, findings, label) {
  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Accept": "application/json",
        "User-Agent": "x402-boundary-inspector/no-spend"
      }
    });
    const text = await response.text();
    const headers = Object.fromEntries(response.headers.entries());
    if (!text) return { status: response.status, headers, body: null };
    try {
      return { status: response.status, headers, body: JSON.parse(text) };
    } catch {
      add(findings, "warning", `${label}.invalid_json`, `${label} response was not valid JSON: ${url}`);
      return { status: response.status, headers, body: { status: response.status, headers, raw: text.slice(0, 500) } };
    }
  } catch (error) {
    add(findings, "error", `${label}.fetch_failed`, `${label} fetch failed: ${error.message}`);
    return { status: null, headers: {}, body: null };
  }
}

function normalizeLocalX402Root(targetPath) {
  if (fs.existsSync(path.join(targetPath, "x402/.well-known/x402.json"))) {
    return targetPath;
  }
  return targetPath;
}

function resolveManifestPath(root, manifestDir, value, fallbacks) {
  if (value) {
    const candidate = path.resolve(manifestDir, value);
    if (fs.existsSync(candidate)) return candidate;
  }
  for (const fallback of fallbacks) {
    const candidate = path.join(root, fallback);
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function firstExisting(candidates) {
  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
}

function readJson(filePath, findings, label) {
  if (!filePath || !fs.existsSync(filePath)) {
    add(findings, "error", `${label}.missing`, `${label} file is missing.`);
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    add(findings, "error", `${label}.invalid_json`, `${label} file is invalid JSON: ${error.message}`);
    return null;
  }
}

function checkLocalSecrets(root, findings) {
  for (const filePath of walk(root)) {
    const relativePath = path.relative(root, filePath);
    if (relativePath.startsWith(".git/") || isBinaryPath(relativePath)) continue;
    const content = safeReadText(filePath);
    if (!content) continue;
    for (const pattern of SECRET_PATTERNS) {
      if (pattern.test(content)) {
        add(findings, "error", "secret.pattern", `Potential signing or wallet secret pattern found in ${relativePath}.`);
        break;
      }
    }
  }
}

function walk(root) {
  const results = [];
  if (!fs.existsSync(root)) return results;
  const stack = [root];
  while (stack.length > 0) {
    const current = stack.pop();
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const absolute = path.join(current, entry.name);
      const relative = path.relative(root, absolute);
      if (relative.startsWith(".git")) continue;
      if (entry.isDirectory()) stack.push(absolute);
      if (entry.isFile()) results.push(absolute);
    }
  }
  return results;
}

function safeReadText(filePath) {
  try {
    const stat = fs.statSync(filePath);
    if (stat.size > 1024 * 1024) return null;
    return fs.readFileSync(filePath, "utf8");
  } catch {
    return null;
  }
}

function writeReports(report, outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "x402-boundary-report.json"), JSON.stringify(report, null, 2) + "\n");
  fs.writeFileSync(path.join(outDir, "x402-boundary-report.md"), markdownReport(report));
}

export function markdownReport(report) {
  const lines = [
    "# x402 Boundary Report",
    "",
    `Target: ${report.target}`,
    `Mode: ${report.mode}`,
    `No-spend inspection: ${report.no_spend ? "yes" : "no"}`,
    `Status: ${report.ok ? "ok" : "failed"}`,
    "",
    `Errors: ${report.summary.errors}`,
    `Warnings: ${report.summary.warnings}`,
    `Info: ${report.summary.info}`,
    "",
    "## Findings",
    ""
  ];

  if (report.findings.length === 0) {
    lines.push("No findings.");
  } else {
    for (const finding of report.findings) {
      lines.push(`- ${finding.severity.toUpperCase()} ${finding.code}: ${finding.message}`);
    }
  }

  return `${lines.join("\n")}\n`;
}

function add(findings, severity, code, message) {
  findings.push({ severity, code, message });
}

function isUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isBinaryPath(relativePath) {
  return /\.(png|jpg|jpeg|gif|webp|pdf|pptx|zip|tgz|tar\.gz)$/i.test(relativePath);
}

function printHelp() {
  console.log(`Usage:
  x402-boundary-inspector inspect <path-or-url> [--json] [--out <dir>]

The inspector performs no-spend checks only. It does not sign payments, submit
transactions, custody keys, or certify seller quality.
`);
}
