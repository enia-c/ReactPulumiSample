# Pulumi バックエンド設定手順

このドキュメントでは、test/stag/prod スタック用の Pulumi S3 バックエンドの設定手順を記載します。

## 前提条件

各AWS環境でS3バケットとKMSキーを事前に作成しておく必要があります。

### 必要なリソース

| 環境 | S3バケット名 | KMSキーエイリアス |
|------|------------|------------------|
| 開発AWS | `pulumi-state-dev-{organization}` | `alias/pulumi-secrets-dev` |
| ステージングAWS | `pulumi-state-stag-{organization}` | `alias/pulumi-secrets-stag` |
| 本番AWS | `pulumi-state-prod-{organization}` | `alias/pulumi-secrets-prod` |

> **Note**: `{organization}` は組織名やプロジェクト名で置き換えてください

---

## 1. S3バケットの作成

各AWS環境で以下のコマンドを実行してS3バケットを作成します。

### 開発AWS環境（testスタック用）

```bash
# 開発AWSアカウントにログイン
aws configure --profile dev

# S3バケット作成
aws s3 mb s3://pulumi-state-dev-{organization} \
  --region ap-northeast-1 \
  --profile dev

# バージョニング有効化（推奨）
aws s3api put-bucket-versioning \
  --bucket pulumi-state-dev-{organization} \
  --versioning-configuration Status=Enabled \
  --profile dev

# 暗号化有効化（推奨）
aws s3api put-bucket-encryption \
  --bucket pulumi-state-dev-{organization} \
  --server-side-encryption-configuration '{
    "Rules": [{
      "ApplyServerSideEncryptionByDefault": {
        "SSEAlgorithm": "AES256"
      }
    }]
  }' \
  --profile dev
```

### ステージングAWS環境（stagスタック用）

```bash
# ステージングAWSアカウントにログイン
aws configure --profile stag

# S3バケット作成
aws s3 mb s3://pulumi-state-stag-{organization} \
  --region ap-northeast-1 \
  --profile stag

# バージョニング有効化
aws s3api put-bucket-versioning \
  --bucket pulumi-state-stag-{organization} \
  --versioning-configuration Status=Enabled \
  --profile stag

# 暗号化有効化
aws s3api put-bucket-encryption \
  --bucket pulumi-state-stag-{organization} \
  --server-side-encryption-configuration '{
    "Rules": [{
      "ApplyServerSideEncryptionByDefault": {
        "SSEAlgorithm": "AES256"
      }
    }]
  }' \
  --profile stag
```

### 本番AWS環境（prodスタック用）

```bash
# 本番AWSアカウントにログイン
aws configure --profile prod

# S3バケット作成
aws s3 mb s3://pulumi-state-prod-{organization} \
  --region ap-northeast-1 \
  --profile prod

# バージョニング有効化
aws s3api put-bucket-versioning \
  --bucket pulumi-state-prod-{organization} \
  --versioning-configuration Status=Enabled \
  --profile prod

# 暗号化有効化
aws s3api put-bucket-encryption \
  --bucket pulumi-state-prod-{organization} \
  --server-side-encryption-configuration '{
    "Rules": [{
      "ApplyServerSideEncryptionByDefault": {
        "SSEAlgorithm": "AES256"
      }
    }]
  }' \
  --profile prod
```

---

## 2. KMSキーの作成（secrets暗号化用）

各AWS環境でPulumiのsecrets暗号化に使用するKMSキーを作成します。

### 開発AWS環境

```bash
# KMSキー作成
aws kms create-key \
  --description "Pulumi secrets encryption key for dev environment" \
  --profile dev

# キーIDを取得（上記コマンドの出力から）
KEY_ID="<上記コマンドで取得したKeyId>"

# エイリアス作成
aws kms create-alias \
  --alias-name alias/pulumi-secrets-dev \
  --target-key-id $KEY_ID \
  --profile dev
```

### ステージングAWS環境

```bash
# KMSキー作成
aws kms create-key \
  --description "Pulumi secrets encryption key for staging environment" \
  --profile stag

# キーIDを取得
KEY_ID="<上記コマンドで取得したKeyId>"

# エイリアス作成
aws kms create-alias \
  --alias-name alias/pulumi-secrets-stag \
  --target-key-id $KEY_ID \
  --profile stag
```

### 本番AWS環境

```bash
# KMSキー作成
aws kms create-key \
  --description "Pulumi secrets encryption key for production environment" \
  --profile prod

# キーIDを取得
KEY_ID="<上記コマンドで取得したKeyId>"

# エイリアス作成
aws kms create-alias \
  --alias-name alias/pulumi-secrets-prod \
  --target-key-id $KEY_ID \
  --profile prod
```

---

## 3. Pulumiスタックの初期化

S3バケットとKMSキーの作成が完了したら、Pulumiスタックを初期化します。

### testスタック（開発AWS環境）

```bash
cd infra/backend

# S3バックエンドとKMS暗号化を指定してスタック作成
pulumi login s3://pulumi-state-dev-{organization}
pulumi stack init test --secrets-provider="awskms://alias/pulumi-secrets-dev?region=ap-northeast-1"

# AWS設定
pulumi config set aws:region ap-northeast-1
pulumi config set aws:profile dev

cd ../frontend

# フロントエンドも同様に設定
pulumi login s3://pulumi-state-dev-{organization}
pulumi stack init test --secrets-provider="awskms://alias/pulumi-secrets-dev?region=ap-northeast-1"
pulumi config set aws:region ap-northeast-1
pulumi config set aws:profile dev
pulumi config set mode min  # CloudFront無効（選択可能）
```

### stagスタック（ステージングAWS環境）

```bash
cd infra/backend

# S3バックエンドとKMS暗号化を指定してスタック作成
pulumi login s3://pulumi-state-stag-{organization}
pulumi stack init stag --secrets-provider="awskms://alias/pulumi-secrets-stag?region=ap-northeast-1"

# AWS設定
pulumi config set aws:region ap-northeast-1
pulumi config set aws:profile stag

cd ../frontend

# フロントエンドも同様に設定
pulumi login s3://pulumi-state-stag-{organization}
pulumi stack init stag --secrets-provider="awskms://alias/pulumi-secrets-stag?region=ap-northeast-1"
pulumi config set aws:region ap-northeast-1
pulumi config set aws:profile stag
# modeは指定不要（stagは常にCloudFront有効）
```

### prodスタック（本番AWS環境）

```bash
cd infra/backend

# S3バックエンドとKMS暗号化を指定してスタック作成
pulumi login s3://pulumi-state-prod-{organization}
pulumi stack init prod --secrets-provider="awskms://alias/pulumi-secrets-prod?region=ap-northeast-1"

# AWS設定
pulumi config set aws:region ap-northeast-1
pulumi config set aws:profile prod

cd ../frontend

# フロントエンドも同様に設定
pulumi login s3://pulumi-state-prod-{organization}
pulumi stack init prod --secrets-provider="awskms://alias/pulumi-secrets-prod?region=ap-northeast-1"
pulumi config set aws:region ap-northeast-1
pulumi config set aws:profile prod
# modeは指定不要（prodは常にCloudFront有効）
```

---

## 4. GitHub Actions用の設定

GitHub ActionsからPulumiを実行する場合、以下の環境変数とシークレットを設定します。

### GitHub Secrets

各環境ごとに以下のシークレットを設定:

**testスタック用（開発AWS）:**
- `AWS_ACCESS_KEY_ID_DEV`
- `AWS_SECRET_ACCESS_KEY_DEV`
- `PULUMI_BACKEND_URL_TEST`: `s3://pulumi-state-dev-{organization}`

**stagスタック用（ステージングAWS）:**
- `AWS_ACCESS_KEY_ID_STAG`
- `AWS_SECRET_ACCESS_KEY_STAG`
- `PULUMI_BACKEND_URL_STAG`: `s3://pulumi-state-stag-{organization}`

**prodスタック用（本番AWS）:**
- `AWS_ACCESS_KEY_ID_PROD`
- `AWS_SECRET_ACCESS_KEY_PROD`
- `PULUMI_BACKEND_URL_PROD`: `s3://pulumi-state-prod-{organization}`

---

## 5. ローカル開発時の設定

ローカル環境（devスタック）は従来通りローカルバックエンドを使用します。

```bash
cd infra/backend

# ローカルバックエンドにログイン
pulumi login file://.pulumi-local

# devスタック作成
pulumi stack init dev
pulumi config set aws:region ap-northeast-1
pulumi config set sample-infra:userName enia  # 自分のユーザ名
pulumi config set sample-infra:mode min       # CloudFront無効（選択可能）

cd ../frontend

# フロントエンドも同様に設定
pulumi login file://.pulumi-local
pulumi stack init dev
pulumi config set aws:region ap-northeast-1
pulumi config set sample-infra:userName enia
pulumi config set sample-infra:mode min
```

---

## 確認方法

スタックが正しく作成されたか確認:

```bash
# バックエンド
cd infra/backend
pulumi stack ls

# フロントエンド
cd infra/frontend
pulumi stack ls
```

期待される出力例:
```
NAME   LAST UPDATE  RESOURCE COUNT  URL
dev    n/a          n/a             file://.pulumi-local
test   n/a          n/a             s3://pulumi-state-dev-{organization}
stag   n/a          n/a             s3://pulumi-state-stag-{organization}
prod   n/a          n/a             s3://pulumi-state-prod-{organization}
```
