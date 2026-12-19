import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { HeadBucketCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { PublishCommand, SNSClient } from '@aws-sdk/client-sns'
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { config } from '../config/env.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const LOCAL_UPLOADS_DIR = path.resolve(__dirname, '../../uploads')

function buildAwsClientConfig(extra = {}) {
  const clientConfig = {
    region: config.aws.region,
    ...extra,
  }
  if (config.aws.accessKeyId && config.aws.secretAccessKey) {
    clientConfig.credentials = {
      accessKeyId: config.aws.accessKeyId,
      secretAccessKey: config.aws.secretAccessKey,
    }
  }
  return clientConfig
}

export function createDynamoDocClient() {
  const dynamoConfig = buildAwsClientConfig(
    config.aws.dynamoEndpoint ? { endpoint: config.aws.dynamoEndpoint } : {},
  )
  const rawClient = new DynamoDBClient(dynamoConfig)
  return DynamoDBDocumentClient.from(rawClient, {
    marshallOptions: { removeUndefinedValues: true },
  })
}

export function createS3Client() {
  return new S3Client(buildAwsClientConfig())
}

export function createSnsClient() {
  return new SNSClient(buildAwsClientConfig())
}

export function isAwsCredentialsConfigured() {
  return Boolean(config.aws.accessKeyId && config.aws.secretAccessKey)
}

/**
 * Uploads an event snapshot or dataset to AWS S3 if AWS_S3_BUCKET is configured,
 * otherwise stores a local artifact in backend/uploads/.
 */
export async function saveSnapshotArtifact({ key, content, contentType = 'application/json' }) {
  const body = typeof content === 'string' ? content : JSON.stringify(content, null, 2)

  if (config.aws.s3Bucket && isAwsCredentialsConfigured()) {
    const s3 = createS3Client()
    await s3.send(
      new PutObjectCommand({
        Bucket: config.aws.s3Bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    )
    return {
      storage: 'aws-s3',
      bucket: config.aws.s3Bucket,
      key,
      location: `s3://${config.aws.s3Bucket}/${key}`,
    }
  }

  await fs.mkdir(LOCAL_UPLOADS_DIR, { recursive: true })
  const safeName = key.replace(/[^a-zA-Z0-9._-]/g, '_')
  const localPath = path.join(LOCAL_UPLOADS_DIR, safeName)
  await fs.writeFile(localPath, body, 'utf-8')

  return {
    storage: 'local-fallback',
    bucket: null,
    key: safeName,
    location: localPath,
    note: 'Set AWS_S3_BUCKET and AWS credentials in .env to persist snapshots directly to Amazon S3.',
  }
}

/**
 * Publishes an SNS alert when predicted density crosses critical threshold.
 */
export async function publishCrowdThresholdAlert({ subject, message }) {
  if (!config.aws.snsTopicArn || !isAwsCredentialsConfigured()) {
    return {
      published: false,
      reason: 'AWS_SNS_TOPIC_ARN or AWS credentials not configured',
    }
  }

  const sns = createSnsClient()
  const result = await sns.send(
    new PublishCommand({
      TopicArn: config.aws.snsTopicArn,
      Subject: subject,
      Message: message,
    }),
  )
  return {
    published: true,
    messageId: result.MessageId,
  }
}

export async function getAwsStatus() {
  const status = {
    region: config.aws.region,
    credentialsConfigured: isAwsCredentialsConfigured(),
    dynamodb: {
      enabled: config.dbProvider === 'dynamodb',
      tablePrefix: config.aws.dynamoPrefix,
      endpoint: config.aws.dynamoEndpoint || 'aws-managed',
    },
    s3: {
      configured: Boolean(config.aws.s3Bucket),
      bucket: config.aws.s3Bucket || null,
      reachable: false,
    },
    sns: {
      configured: Boolean(config.aws.snsTopicArn),
      topicArn: config.aws.snsTopicArn || null,
    },
  }

  if (config.aws.s3Bucket && isAwsCredentialsConfigured()) {
    try {
      const s3 = createS3Client()
      await s3.send(new HeadBucketCommand({ Bucket: config.aws.s3Bucket }))
      status.s3.reachable = true
    } catch {
      status.s3.reachable = false
    }
  }

  return status
}
