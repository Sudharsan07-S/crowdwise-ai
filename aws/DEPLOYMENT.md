# CrowdWise AI — AWS Cloud Deployment Guide

This guide describes how to deploy **CrowdWise AI** on AWS using **Amazon DynamoDB**, **Amazon S3**, **Amazon SNS**, and Docker containers (Amazon ECS / EC2 / App Runner) + S3/CloudFront for the React frontend.

## 1. Provision Core AWS Resources (CloudFormation / SAM)

Deploy [aws/template.yaml](template.yaml) using the AWS CLI:

```bash
aws cloudformation deploy \
  --template-file aws/template.yaml \
  --stack-name crowdwise-ai-prod \
  --parameter-overrides EnvironmentName=prod TablePrefix=crowdwise_
```

Retrieve the stack outputs (`SnapshotsBucketName` and `CrowdAlertTopicArn`):

```bash
aws cloudformation describe-stacks \
  --stack-name crowdwise-ai-prod \
  --query "Stacks[0].Outputs"
```

*(Alternatively, you can initialize the DynamoDB tables directly via the Node script in `backend/`: `npm run aws:init-dynamodb`.)*

## 2. Configure Backend Environment Variables

Set these variables in `backend/.env` or your ECS/App Runner Task Definition:

```env
PORT=5000
JWT_SECRET=<strong-random-secret>
DB_PROVIDER=dynamodb
ML_SERVICE_URL=http://<ml-service-host>:8000
AWS_REGION=ap-south-1
AWS_DYNAMODB_TABLE_PREFIX=crowdwise_
AWS_S3_BUCKET=<SnapshotsBucketName>
AWS_SNS_TOPIC_ARN=<CrowdAlertTopicArn>
```

When running on EC2 / ECS / App Runner, attach an IAM Role with permissions for:
- `dynamodb:PutItem`, `dynamodb:GetItem`, `dynamodb:UpdateItem`, `dynamodb:DeleteItem`, `dynamodb:Scan` on `crowdwise_*`
- `s3:PutObject`, `s3:GetObject`, `s3:HeadBucket` on `SnapshotsBucket`
- `sns:Publish` on `CrowdAlertTopic`

## 3. Containerized Services (ECS / EC2 / Docker Compose)

Build and run all three containers locally or on an EC2 host:

```bash
docker compose up --build -d
```

- `ml-service` (`ml-service/Dockerfile`) exposes port `8000` with pre-trained Scikit-learn models.
- `backend` (`backend/Dockerfile`) exposes port `5000`.
- `frontend` (`frontend/Dockerfile`) builds the Vite bundle and serves it via Nginx on port `80` with `/api/` reverse-proxied to `backend:5000`.

## 4. Optional Static Frontend Hosting (S3 + CloudFront)

1. Set `VITE_API_URL=https://api.yourdomain.com/api` in `frontend/.env`.
2. Run `npm run build` in `frontend/`.
3. Sync `frontend/dist/` to an S3 static website bucket fronted by Amazon CloudFront with an SPA fallback (`404 -> /index.html`).
