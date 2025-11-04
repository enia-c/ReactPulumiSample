#!/bin/bash

set -e

# 引数チェック
if [ -z "$1" ]; then
  echo "❌ Error: User name is required"
  echo "Usage: ./deploy-dev.sh <username> [-full]"
  echo "Example: ./deploy-dev.sh alice       # min mode (no CloudFront)"
  echo "Example: ./deploy-dev.sh alice -full # full mode (with CloudFront)"
  exit 1
fi

# ユーザ名取得
USER_NAME=$1
STACK_NAME="dev"

# モード設定（デフォルトは min、-full オプションで full）
MODE="min"
if [ "$2" = "-full" ]; then
  MODE="full"
fi

# ディレクトリ設定
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
INFRA_DIR="$(cd ${SCRIPT_DIR}/.. && pwd)"
PROJECT_DIR="$(cd ${SCRIPT_DIR}/../.. && pwd)"


# ローカルへのデプロイの場合はパスワード不要に
export PULUMI_CONFIG_PASSPHRASE=""
# ローカルバックエンドを使用
export PULUMI_BACKEND_URL=file://$(pwd)/.pulumi-local


echo "🚀 Deploying to AWS Development (${STACK_NAME} for ${USER_NAME})..."
# ========================================
# Backend Build
# ========================================
echo "📦 Building backend..."
cd "${PROJECT_DIR}/apps/backend"
npm run build
# cp ./package.json dist/

# ========================================
# Backend Infrastructure Deploy
# ========================================
echo "☁️  Deploying backend infrastructure with Pulumi..."
cd "${INFRA_DIR}/backend"

pulumi stack select ${STACK_NAME} --create 2>/dev/null || pulumi stack select ${STACK_NAME}
pulumi config set aws:region ap-northeast-1
pulumi config set sample-infra-backend:userName ${USER_NAME}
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
echo "VITE_API_ENDPOINT=${API_URL}" > .env.dev
npm run build -- --mode dev

# ========================================
# Frontend Infrastructure Deploy
# ========================================
echo "☁️  Deploying frontend infrastructure with Pulumi..."
cd "${INFRA_DIR}/frontend"

pulumi stack select ${STACK_NAME} --create 2>/dev/null || pulumi stack select ${STACK_NAME}
pulumi config set aws:region ap-northeast-1
pulumi config set sample-infra-frontend:userName ${USER_NAME}
pulumi config set sample-infra-frontend:mode ${MODE}

pulumi up --yes --parallel 100

# フロントエンドの出力を取得
CDN_URL=$(pulumi stack output cdnUrl)
BUCKET_NAME=$(pulumi stack output bucketName)
DISTRIBUTION_ID=$(pulumi stack output distributionId 2>/dev/null || echo "")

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