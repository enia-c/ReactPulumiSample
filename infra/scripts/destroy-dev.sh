#!/bin/bash

set -e

# 引数チェック
if [ -z "$1" ]; then
  echo "❌ Error: User name is required"
  echo "Usage: ./destroy-dev.sh <username>"
  echo "Example: ./destroy-dev.sh alice"
  exit 1
fi

# ユーザ名取得（参照用のみ）
USER_NAME=$1
STACK_NAME="dev"

# ディレクトリ設定
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
INFRA_DIR="$(cd ${SCRIPT_DIR}/.. && pwd)"
PROJECT_DIR="$(cd ${SCRIPT_DIR}/../.. && pwd)"


# ローカルバックエンドを使用
export PULUMI_BACKEND_URL=file://$(pwd)/.pulumi-local
export PULUMI_CONFIG_PASSPHRASE=""


echo "🗑️  Destroying AWS Development environment (${STACK_NAME} for ${USER_NAME})..."

# ========================================
# Frontend Infrastructure Destroy
# ========================================
echo "☁️  Destroying frontend infrastructure with Pulumi..."
cd "${INFRA_DIR}/frontend"

# スタックが存在するか確認
if pulumi stack select ${STACK_NAME} 2>/dev/null; then
  pulumi destroy --yes --parallel 10
  echo "✅ Frontend infrastructure destroyed"
else
  echo "⚠️  Stack ${STACK_NAME} not found, skipping..."
fi

# ========================================
# Backend Infrastructure Destroy
# ========================================
echo "☁️  Destroying backend infrastructure with Pulumi..."
cd "${INFRA_DIR}/backend"

# スタックが存在するか確認
if pulumi stack select ${STACK_NAME} 2>/dev/null; then
  pulumi destroy --yes --parallel 10
  echo "✅ Backend infrastructure destroyed"
else
  echo "⚠️  Stack ${STACK_NAME} not found, skipping..."
fi

echo ""
echo "✅ Environment destroyed (resources only)"
echo "ℹ️  Stacks are kept for future use:"
echo "   - backend: ${STACK_NAME}"
echo "   - frontend: ${STACK_NAME}"
echo ""
echo "💡 To delete the stacks completely, run:"
echo "   cd infra/backend"
echo "   export PULUMI_CONFIG_PASSPHRASE=\"\""
echo "   export PULUMI_BACKEND_URL=file://\$(pwd)/../.pulumi-local"
echo "   pulumi stack select ${STACK_NAME}"
echo "   pulumi stack rm ${STACK_NAME} --yes"
echo ""
echo "   cd ../frontend"
echo "   pulumi stack select ${STACK_NAME}"
echo "   pulumi stack rm ${STACK_NAME} --yes"