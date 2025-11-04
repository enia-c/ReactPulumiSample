#!/bin/bash

set -e

# prodスタックは本番AWS環境にデプロイ
# GitHub Actionsから実行されることを想定
# CloudFrontは常に有効

STACK_NAME="prod"

# ディレクトリ設定
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
INFRA_DIR="$(cd ${SCRIPT_DIR}/.. && pwd)"
PROJECT_DIR="$(cd ${SCRIPT_DIR}/../.. && pwd)"

# S3バックエンドを使用（環境変数で設定されることを想定）
# export PULUMI_BACKEND_URL=s3://pulumi-state-prod-{organization}
# export AWS_PROFILE=prod （またはAWS_ACCESS_KEY_ID/AWS_SECRET_ACCESS_KEY）

echo "🚀 Deploying to AWS Production environment (${STACK_NAME})..."

# ========================================
# Backend Build
# ========================================
echo "📦 Building backend..."
cd "${PROJECT_DIR}/apps/backend"
npm run build

# ========================================
# Backend Infrastructure Deploy
# ========================================
echo "☁️  Deploying backend infrastructure with Pulumi..."
cd "${INFRA_DIR}/backend"

pulumi stack select ${STACK_NAME} || (echo "❌ Stack ${STACK_NAME} not found. Please create it first." && exit 1)
pulumi config set sample-infra-backend:lambdaCodePath "${PROJECT_DIR}/apps/backend/dist"

pulumi up --yes --parallel 100

# バックエンドの出力を取得
API_URL=$(pulumi stack output apiUrl)

# ========================================
# Frontend Build
# ========================================
echo ""
echo "🎨 Building frontend..."
cd "${PROJECT_DIR}/apps/frontend"

# 環境変数を設定してビルド
echo "VITE_API_ENDPOINT=${API_URL}" > .env.production
npm run build -- --mode production

# ========================================
# Frontend Infrastructure Deploy
# ========================================
echo "☁️  Deploying frontend infrastructure with Pulumi..."
cd "${INFRA_DIR}/frontend"

pulumi stack select ${STACK_NAME} || (echo "❌ Stack ${STACK_NAME} not found. Please create it first." && exit 1)

pulumi up --yes --parallel 100

# フロントエンドの出力を取得
CDN_URL=$(pulumi stack output cdnUrl)
BUCKET_NAME=$(pulumi stack output bucketName)
DISTRIBUTION_ID=$(pulumi stack output distributionId)

# ========================================
# Summary
# ========================================
echo ""
echo "✅ Deployment complete!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📝 Stack:        ${STACK_NAME}"
echo "🔗 Frontend URL: ${CDN_URL}"
echo "🔗 API URL:      ${API_URL}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "💡 Access your app at: ${CDN_URL}"
echo "⚠️  CloudFront cache invalidation may take a few minutes"
