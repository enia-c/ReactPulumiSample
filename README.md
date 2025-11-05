# Sample Infrastructure

このドキュメントは、sample-infraプロジェクトの新規メンバー向けオンボーディングガイドです。

## 目次

1. [プロジェクト概要](#プロジェクト概要)
2. [環境構成](#環境構成)
3. [前提条件](#前提条件)
4. [開発環境セットアップ](#開発環境セットアップ)
5. [Git設定](#git設定)
6. [デプロイ方法](#デプロイ方法)
7. [よくある質問](#よくある質問)
8. [トラブルシューティング](#トラブルシューティング)

---

## プロジェクト概要

sample-infraは、React（フロントエンド）とLambda + API Gateway（バックエンド）を使用したWebアプリケーションのインフラストラクチャ定義です。

### 技術スタック

- **IaC（Infrastructure as Code）**: Pulumi (TypeScript)
- **クラウド**: AWS
- **フロントエンド**: S3 + CloudFront (optional)
- **バックエンド**: Lambda + API Gateway (HTTP API)
- **開発環境**: devbox

---

## 環境構成

### AWS環境

| 環境 | AWSアカウント | 用途 |
|------|-------------|------|
| 開発 | 開発AWS | 個人開発環境（dev）、チーム共有テスト環境（test） |
| ステージング | ステージングAWS | 本番前検証環境（stag） |
| 本番 | 本番AWS | 本番環境（prod） |

### Pulumiスタック構成

| スタック | AWS環境 | Pulumiバックエンド | CloudFront | デプロイ元 | 備考 |
|---------|---------|------------------|-----------|----------|------|
| **dev** | 開発AWS | ローカル | 選択可 | ローカル | チームメンバごとに独立した環境 |
| **test** | 開発AWS | 開発AWS S3 | 選択可 | GitHub Actions | チーム共有のテスト環境 |
| **stag** | ステージングAWS | ステージングAWS S3 | 必須 | GitHub Actions | 本番と同等構成 |
| **prod** | 本番AWS | 本番AWS S3 | 必須 | GitHub Actions | 本番環境 |

### プロジェクト構成

```
infra/
├── backend/              # バックエンドインフラ（Lambda + API Gateway）
│   ├── Pulumi.yaml       # プロジェクト定義 (name: sample-infra-backend)
│   ├── Pulumi.dev.yaml   # devスタック設定
│   ├── index.ts          # メインエントリーポイント
│   └── resources/        # リソース定義
│       ├── apiGateway.ts
│       ├── lambdaRole.ts
│       └── lambdaFunctions.ts
│
├── frontend/             # フロントエンドインフラ（S3 + CloudFront）
│   ├── Pulumi.yaml       # プロジェクト定義 (name: sample-infra-frontend)
│   ├── Pulumi.dev.yaml   # devスタック設定
│   ├── index.ts          # メインエントリーポイント
│   └── resources/        # リソース定義
│       ├── s3.ts
│       ├── cloudfront.ts
│       └── deploy.ts
│
└── scripts/              # デプロイスクリプト
    ├── deploy-dev.sh     # dev環境デプロイ（ローカル実行）
    ├── deploy-test.sh    # test環境デプロイ（GitHub Actions）
    ├── deploy-stag.sh    # stag環境デプロイ（GitHub Actions）
    ├── deploy-prod.sh    # prod環境デプロイ（GitHub Actions）
    └── destroy-dev.sh    # dev環境削除
```

---

## 前提条件

開発環境のセットアップには以下が必要です：

1. **devbox** がインストール済み
2. **GitHubアカウント** とリポジトリへのアクセス権
3. **AWSアカウント** の開発環境へのアクセス権
4. **AWS CLI** の認証設定（開発AWSアカウント）

---

## 開発環境セットアップ

詳細は [docs/infra/setup.md](./docs/infra/setup.md) を参照してください。

### クイックスタート

```bash
# 1. プロジェクトルートに移動
cd /path/to/sample

# 2. 依存関係のインストール
pnpm install

# 3. devスタックの初期化（初回のみ）
cd infra/backend
bash -c 'eval "$(devbox shellenv)" && pulumi login file://../.pulumi-local'
bash -c 'eval "$(devbox shellenv)" && pulumi stack init dev'
bash -c 'eval "$(devbox shellenv)" && pulumi config set aws:region ap-northeast-1'
bash -c 'eval "$(devbox shellenv)" && pulumi config set sample-infra-backend:userName <あなたの名前>'

cd ../frontend
bash -c 'eval "$(devbox shellenv)" && pulumi login file://../.pulumi-local'
bash -c 'eval "$(devbox shellenv)" && pulumi stack init dev'
bash -c 'eval "$(devbox shellenv)" && pulumi config set aws:region ap-northeast-1'
bash -c 'eval "$(devbox shellenv)" && pulumi config set sample-infra-frontend:userName <あなたの名前>'
bash -c 'eval "$(devbox shellenv)" && pulumi config set sample-infra-frontend:mode min'

# 4. dev環境へデプロイ
cd ../..
pnpm run deploy:dev <あなたの名前>
```

---

## Git設定

プロジェクトのクローンやpush/pullを行うには、Gitの設定とGitHubの認証が必要です。

詳細は **[Git設定ガイド](./docs/git-setup.md)** を参照してください。

---

## デプロイ方法

詳細は [docs/infra/deployment.md](./docs/infra/deployment.md) を参照してください。

### dev環境（ローカルから実行）

```bash
# CloudFront無効（デフォルト）
pnpm run deploy:dev <あなたの名前>

# CloudFront有効
pnpm run deploy:dev <あなたの名前> -full
```

**例:**
```bash
pnpm run deploy:dev enia
```

デプロイされるリソース名の例:
- Lambda: `sample-infra-enia-dev-hello`
- S3バケット: `sample-infra-enia-dev-frontend`

### dev環境の削除

```bash
pnpm run destroy:dev <あなたの名前>
```

### test/stag/prod環境（GitHub Actionsから実行）

これらの環境はGitHub Actionsから自動デプロイされます。
手動で実行する場合は、[docs/infra/deployment.md](./docs/infra/deployment.md)を参照してください。

---

## Pulumiスタック識別子

Pulumiでは、以下の3階層でスタックを一意に識別します：

```
organization / project-name / stack-name
```

### 本プロジェクトでの構成

| スタック | バックエンドプロジェクト | フロントエンドプロジェクト |
|---------|---------------------|----------------------|
| dev | `organization/sample-infra-backend/dev` | `organization/sample-infra-frontend/dev` |
| test | `organization/sample-infra-backend/test` | `organization/sample-infra-frontend/test` |
| stag | `organization/sample-infra-backend/stag` | `organization/sample-infra-frontend/stag` |
| prod | `organization/sample-infra-backend/prod` | `organization/sample-infra-frontend/prod` |

**重要:** `organization`はローカルバックエンドでは固定値です。S3バックエンドの場合も同様です。

---

## リソース命名規則

### dev環境
```
{project-name}-{userName}-{stack}-{resource-type}
```
**例:** `sample-infra-enia-dev-lambda`, `sample-infra-enia-dev-frontend`

### test/stag/prod環境
```
{project-name}-{stack}-{resource-type}
```
**例:** `sample-infra-test-lambda`, `sample-infra-stag-frontend`

---

## CloudFrontの有効化ルール

| スタック | CloudFront | 制御方法 |
|---------|-----------|---------|
| dev | 選択可 | `mode`パラメータ (`min`=無効, `full`=有効) |
| test | 選択可 | `mode`パラメータ (`min`=無効, `full`=有効) |
| stag | 常に有効 | 固定 |
| prod | 常に有効 | 固定 |

**コスト削減のため、dev/testではCloudFrontを無効化できます。**

---

## よくある質問

### Q1: devスタックとtest スタックの違いは？

- **devスタック**:
  - 個人の開発環境
  - ローカルバックエンド（`.pulumi-local/`）を使用
  - ユーザ名がリソース名に含まれる
  - ローカルから直接デプロイ

- **testスタック**:
  - チーム共有のテスト環境
  - S3バックエンド（開発AWS）を使用
  - GitHub Actionsから自動デプロイ

### Q2: なぜbackendとfrontendでPulumiプロジェクトが分かれているの？

- 異なるインフラ構成を別々に管理するため
- frontendからbackendのAPI URLを参照する必要があるため（StackReference使用）
- デプロイを個別に実行できるため

### Q3: `sample-infra-backend:userName` の設定を忘れるとどうなる？

devスタックでは、`userName`が必須設定です。未設定の場合、以下のエラーが発生します：

```
error: Missing required configuration variable 'sample-infra-backend:userName'
    please set a value using the command `pulumi config set sample-infra-backend:userName <value>`
```

### Q4: 他のメンバーのdev環境と競合しない？

競合しません。ユーザ名がリソース名に含まれるため、AWS上で独立したリソースが作成されます。

---

## トラブルシューティング

### エラー: `userName is required`

**原因:** devスタックでuserNameが未設定

**解決方法:**
```bash
cd infra/backend
bash -c 'eval "$(devbox shellenv)" && pulumi config set sample-infra-backend:userName <あなたの名前>'

cd ../frontend
bash -c 'eval "$(devbox shellenv)" && pulumi config set sample-infra-frontend:userName <あなたの名前>'
```

### エラー: `Stack not found`

**原因:** Pulumiスタックが初期化されていない

**解決方法:**
```bash
cd infra/backend
bash -c 'eval "$(devbox shellenv)" && pulumi login file://../.pulumi-local'
bash -c 'eval "$(devbox shellenv)" && pulumi stack init dev'
```

### StackReferenceエラー

**原因:** frontendデプロイ時にbackendスタックが見つからない

**解決方法:**
1. backendを先にデプロイする
2. frontendとbackendのスタック名が一致しているか確認

### devboxコマンドが見つからない

**原因:** devboxがインストールされていない

**解決方法:**
devboxのインストール手順に従ってインストールしてください。

---

## 関連ドキュメント

- [環境セットアップガイド](./docs/infra/setup.md)
- [デプロイメントガイド](./docs/infra/deployment.md)
- [Pulumiバックエンド設定手順](./docs/infra/pulumi-backend-setup.md)

---

## サポート

質問やissueがある場合は、チームのSlackチャンネルまたはGitHub Issuesで報告してください。
