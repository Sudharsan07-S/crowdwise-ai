import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../../.env') })

function normalizeServiceUrl(rawUrl, fallback) {
  const value = (rawUrl || fallback).trim().replace(/\/$/, '')
  return /^https?:\/\//i.test(value) ? value : `http://${value}`
}

export const config = {
  port: Number(process.env.PORT || 5000),
  jwtSecret: process.env.JWT_SECRET || 'crowdwise-dev-secret',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  dbProvider: (process.env.DB_PROVIDER || 'sqlite').toLowerCase(),
  sqlitePath: path.resolve(__dirname, '../../', process.env.SQLITE_PATH || './data/crowdwise.sqlite'),
  mlServiceUrl: normalizeServiceUrl(process.env.ML_SERVICE_URL, 'http://127.0.0.1:8000'),
  aws: {
    region: process.env.AWS_REGION || 'ap-south-1',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
    dynamoPrefix: process.env.AWS_DYNAMODB_TABLE_PREFIX || 'crowdwise_',
    dynamoEndpoint: process.env.AWS_DYNAMODB_ENDPOINT || '',
    s3Bucket: process.env.AWS_S3_BUCKET || '',
    snsTopicArn: process.env.AWS_SNS_TOPIC_ARN || '',
  },
}
