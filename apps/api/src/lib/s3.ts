import { readEnv } from "@repo/config";
import { getSignedUrl as getCloudFrontSignedUrl } from "@aws-sdk/cloudfront-signer";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

type HeadObjectResult = {
  contentLength: number | null;
  contentType: string | null;
};

let cachedS3Client: S3Client | null = null;

export function getS3Client() {
  if (cachedS3Client) {
    return cachedS3Client;
  }

  const env = readEnv();

  cachedS3Client = new S3Client({
    region: env.AWS_S3_REGION,
    credentials:
      env.AWS_ACCESS_KEY_ID && env.AWS_SECRET_ACCESS_KEY
        ? {
            accessKeyId: env.AWS_ACCESS_KEY_ID,
            secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
          }
        : undefined,
  });

  return cachedS3Client;
}

export async function createPresignedPutUrl(
  bucket: string,
  key: string,
  contentType: string,
  _maxSize: number,
  expiresIn = 300,
) {
  return getSignedUrl(
    getS3Client(),
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
    }),
    { expiresIn },
  );
}

export async function createPresignedGetUrl(
  bucket: string,
  key: string,
  expiresIn = 60,
) {
  return getSignedUrl(
    getS3Client(),
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    }),
    { expiresIn },
  );
}

export async function headBucket(bucket: string) {
  await getS3Client().send(
    new HeadBucketCommand({
      Bucket: bucket,
    }),
  );
}

export function createSignedCloudFrontUrl(
  url: string,
  keyPairId: string,
  privateKey: string,
  expiresIn = 60,
) {
  return getCloudFrontSignedUrl({
    url,
    keyPairId,
    privateKey: normalizePrivateKey(privateKey),
    dateLessThan: new Date(Date.now() + expiresIn * 1000),
  });
}

export async function headObject(
  bucket: string,
  key: string,
): Promise<HeadObjectResult | null> {
  try {
    const response = await getS3Client().send(
      new HeadObjectCommand({
        Bucket: bucket,
        Key: key,
      }),
    );

    return {
      contentLength: response.ContentLength ?? null,
      contentType: response.ContentType ?? null,
    };
  } catch (error) {
    if (isMissingObjectError(error)) {
      return null;
    }

    throw error;
  }
}

export async function deleteObject(bucket: string, key: string) {
  await getS3Client().send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    }),
  );
}

function isMissingObjectError(error: unknown) {
  if (!(error instanceof Error)) {
    return false;
  }

  const candidate = error as Error & {
    name?: string;
    $metadata?: { httpStatusCode?: number };
  };

  return (
    candidate.name === "NotFound" ||
    candidate.name === "NoSuchKey" ||
    candidate.$metadata?.httpStatusCode === 404
  );
}

function normalizePrivateKey(privateKey: string) {
  return privateKey.replace(/\\n/g, "\n");
}
