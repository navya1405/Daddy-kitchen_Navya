import { createHash, createHmac } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, resolve } from "node:path";
import { fileURLToPath } from "node:url";

type Env = Record<string, string>;

const envFile = process.argv[2] ?? "env/.env.development.uk";
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const resolvedEnvFile = isAbsolute(envFile)
  ? envFile
  : resolve(repoRoot, envFile);

if (!existsSync(resolvedEnvFile)) {
  throw new Error(`Env file not found: ${resolvedEnvFile}`);
}

const env = {
  ...process.env,
  ...parseEnv(readFileSync(resolvedEnvFile, "utf8")),
};
const bucket = requireEnv(env, "AWS_S3_BUCKET");
const region = env.AWS_S3_REGION || "eu-west-2";
const accessKeyId = requireEnv(env, "AWS_ACCESS_KEY_ID");
const secretAccessKey = requireEnv(env, "AWS_SECRET_ACCESS_KEY");
const cdnBaseUrl = normalizeUrl(requireEnv(env, "CDN_BASE_URL"));
const market = (env.APP_MARKET || "UK").toLowerCase();

const body = `Daddy's Kitchen media CDN test ${new Date().toISOString()}\n`;
const objectKey = `${market}/public/media-health-check/${Date.now()}.txt`;
const s3Url = `https://${bucket}.s3.${region}.amazonaws.com/${objectKey}`;
const cdnUrl = `${cdnBaseUrl}/${objectKey}`;

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

async function main() {
  console.log(`Uploading test object: ${objectKey}`);
  await signedS3Request("PUT", s3Url, body, {
    contentType: "text/plain; charset=utf-8",
  });

  try {
    console.log(`Checking CDN URL: ${cdnUrl}`);
    const response = await fetchWithRetry(cdnUrl, 8, 1500);
    const text = await response.text();

    if (!response.ok) {
      throw new Error(`CDN returned ${response.status}: ${text.slice(0, 300)}`);
    }

    if (text !== body) {
      throw new Error("CDN response body did not match uploaded object.");
    }

    console.log("Media CDN test passed.");
  } finally {
    console.log("Deleting test object from S3.");
    await signedS3Request("DELETE", s3Url, "");
  }
}

function parseEnv(contents: string): Env {
  const parsed: Env = {};

  for (const line of contents.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) continue;

    const key = trimmed.slice(0, separatorIndex).trim();
    let value = trimmed.slice(separatorIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    parsed[key] = value.replace(/\\n/g, "\n");
  }

  return parsed;
}

function requireEnv(env: NodeJS.ProcessEnv | Env, key: string): string {
  const value = env[key];
  if (!value) {
    throw new Error(`Missing required env var: ${key}`);
  }
  return value;
}

function normalizeUrl(value: string): string {
  const withScheme = /^https?:\/\//.test(value) ? value : `https://${value}`;
  return withScheme.replace(/\/$/, "");
}

async function signedS3Request(
  method: "PUT" | "DELETE",
  url: string,
  body: string,
  options: { contentType?: string } = {},
) {
  const requestUrl = new URL(url);
  const payloadHash = sha256Hex(body);
  const amzDate = toAmzDate(new Date());
  const dateStamp = amzDate.slice(0, 8);
  const headers: Record<string, string> = {
    host: requestUrl.host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
  };

  if (options.contentType) {
    headers["content-type"] = options.contentType;
  }

  if (env.AWS_SESSION_TOKEN) {
    headers["x-amz-security-token"] = env.AWS_SESSION_TOKEN;
  }

  const signedHeaders = Object.keys(headers).sort().join(";");
  const canonicalHeaders = Object.keys(headers)
    .sort()
    .map((key) => `${key}:${headers[key]}\n`)
    .join("");
  const canonicalRequest = [
    method,
    requestUrl.pathname,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");
  const credentialScope = `${dateStamp}/${region}/s3/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");
  const signingKey = getSignatureKey(secretAccessKey, dateStamp, region, "s3");
  const signature = hmacHex(signingKey, stringToSign);
  const authorization =
    `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const response = await fetch(url, {
    method,
    headers: {
      ...headers,
      Authorization: authorization,
    },
    body: method === "PUT" ? body : undefined,
  });

  if (!response.ok) {
    throw new Error(
      `S3 ${method} failed with ${response.status}: ${await response.text()}`,
    );
  }
}

async function fetchWithRetry(url: string, attempts: number, delayMs: number) {
  let lastResponse: Response | null = null;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    lastResponse = await fetch(url, { cache: "no-store" });
    if (lastResponse.ok) return lastResponse;

    if (attempt < attempts) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  return lastResponse ?? fetch(url, { cache: "no-store" });
}

function toAmzDate(date: Date): string {
  return date.toISOString().replace(/[:-]|\.\d{3}/g, "");
}

function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function hmac(key: Buffer | string, value: string): Buffer {
  return createHmac("sha256", key).update(value).digest();
}

function hmacHex(key: Buffer, value: string): string {
  return createHmac("sha256", key).update(value).digest("hex");
}

function getSignatureKey(
  secret: string,
  dateStamp: string,
  awsRegion: string,
  service: string,
): Buffer {
  const dateKey = hmac(`AWS4${secret}`, dateStamp);
  const dateRegionKey = hmac(dateKey, awsRegion);
  const dateRegionServiceKey = hmac(dateRegionKey, service);
  return hmac(dateRegionServiceKey, "aws4_request");
}
