# デプロイメントガイド

このドキュメントでは、各環境へのデプロイ方法を説明します。

## 目次

1. [デプロイ概要](#デプロイ概要)
2. [dev環境へのデプロイ](#dev環境へのデプロイ)
3. [test環境へのデプロイ](#test環境へのデプロイ)
4. [stag環境へのデプロイ](#stag環境へのデプロイ)
5. [prod環境へのデプロイ](#prod環境へのデプロイ)
6. [デプロイフロー](#デプロイフロー)
7. [トラブルシューティング](#トラブルシューティング)

---

## デプロイ概要

### 環境別デプロイ方法

| 環境 | デプロイ元 | 実行方法 | Pulumiバックエンド |
|------|----------|---------|------------------|
| **dev** | ローカル | `pnpm run deploy:dev <username>` | ローカル |
| **test** | GitHub Actions | 自動 or 手動トリガー | 開発AWS S3 |
| **stag** | GitHub Actions | 自動 or 手動トリガー | ステージングAWS S3 |
| **prod** | GitHub Actions | 手動トリガーのみ | 本番AWS S3 |

---

## dev環境へのデプロイ

dev環境は、開発者個人の環境です。ローカルから直接デプロイします。

### 前提条件

- [環境セットアップ](./setup.md)が完了していること
- AWS認証情報が設定されていること（開発AWSアカウント）

### デプロイコマンド

```bash
# プロジェクトルートで実行

# CloudFront無効（デフォルト、コスト削減）
pnpm run deploy:dev <あなたの名前>

# CloudFront有効（本番に近い構成でテストしたい場合）
pnpm run deploy:dev <あなたの名前> -full
```

### 実行例

```bash
# CloudFront無効でデプロイ
pnpm run deploy:dev enia

# CloudFront有効でデプロイ
pnpm run deploy:dev enia -full
```

### デプロイされるリソース

ユーザ名が `enia` の場合：

**Backend:**
- Lambda関数: `sample-infra-enia-dev-hello`
- API Gateway: `sample-infra-enia-dev-api`
- IAM Role: `sample-infra-enia-dev-lambda-role`

**Frontend:**
- S3バケット: `sample-infra-enia-dev-frontend`
- CloudFront Distribution: `sample-infra-enia-dev-cdn` (fullモードのみ)

### デプロイフロー

1. バックエンド（Lambda）のビルド
2. バックエンドインフラのデプロイ（Pulumi）
3. API URLの取得
4. フロントエンド（React）のビルド（API URLを環境変数に設定）
5. フロントエンドインフラのデプロイ（Pulumi）
6. デプロイ完了（URLが表示される）

### デプロイ時間

- **minモード（CloudFront無効）**: 約2-3分
- **fullモード（CloudFront有効）**: 約10-15分（CloudFrontの作成に時間がかかる）

### アクセス方法

デプロイ完了後、以下のように表示されます：

```
✅ Deployment complete!
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📝 Stack:        dev
🔗 Frontend URL: http://sample-infra-enia-dev-frontend.s3-website-ap-northeast-1.amazonaws.com
🔗 API URL:      https://xxxxxxxxxx.execute-api.ap-northeast-1.amazonaws.com
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

💡 Access your app at: http://sample-infra-enia-dev-frontend.s3-website-ap-northeast-1.amazonaws.com
```

ブラウザで`Frontend URL`にアクセスしてください。

---

## dev環境の削除

開発が完了したら、リソースを削除してコストを節約しましょう。

### 削除コマンド

```bash
pnpm run destroy:dev <あなたの名前>
```

### 実行例

```bash
pnpm run destroy:dev enia
```

### 削除フロー

1. フロントエンドインフラの削除（S3バケット、CloudFront）
2. バックエンドインフラの削除（Lambda、API Gateway、IAM Role）
3. 削除完了

**注意:** Pulumiスタック自体は削除されません。再度デプロイする際に同じスタックを使用できます。

---

## test環境へのデプロイ

test環境は、チーム共有のテスト環境です。GitHub Actionsから自動デプロイされます。

### 前提条件

- test環境用のPulumiスタックが初期化されていること（[pulumi-backend-setup.md](./pulumi-backend-setup.md)参照）
- GitHub SecretsにAWS認証情報が設定されていること

### 自動デプロイ

以下のタイミングで自動デプロイされます：
- `main`ブランチへのマージ
- Pull Requestの作成/更新（プレビューデプロイ）

### 手動デプロイ

GitHub Actionsから手動でデプロイすることも可能です。

1. GitHubリポジトリの`Actions`タブを開く
2. `Deploy to Test`ワークフローを選択
3. `Run workflow`ボタンをクリック
4. `main`ブランチを選択して実行

### ローカルから手動デプロイ（管理者向け）

```bash
# test環境用の環境変数を設定
export PULUMI_BACKEND_URL=s3://pulumi-state-dev-{organization}
export AWS_PROFILE=dev

# プロジェクトルートで実行
cd infra/scripts
bash -c 'eval "$(devbox shellenv)" && ./deploy-test.sh'

# CloudFront有効でデプロイ
bash -c 'eval "$(devbox shellenv)" && ./deploy-test.sh -full'
```

---

## stag環境へのデプロイ

stag環境は、本番前の検証環境です。本番と同等の構成（CloudFront有効）でデプロイされます。

### 前提条件

- stag環境用のPulumiスタックが初期化されていること（[pulumi-backend-setup.md](./pulumi-backend-setup.md)参照）
- GitHub SecretsにAWS認証情報が設定されていること（ステージングAWS）

### 自動デプロイ

以下のタイミングで自動デプロイされます：
- `release/*`ブランチへのマージ
- タグの作成（例: `v1.0.0-rc1`）

### 手動デプロイ

GitHub Actionsから手動でデプロイします。

1. GitHubリポジトリの`Actions`タブを開く
2. `Deploy to Staging`ワークフローを選択
3. `Run workflow`ボタンをクリック
4. デプロイ対象のブランチ/タグを選択して実行

### ローカルから手動デプロイ（管理者向け）

```bash
# stag環境用の環境変数を設定
export PULUMI_BACKEND_URL=s3://pulumi-state-stag-{organization}
export AWS_PROFILE=stag

# プロジェクトルートで実行
cd infra/scripts
bash -c 'eval "$(devbox shellenv)" && ./deploy-stag.sh'
```

**注意:** stagは常にCloudFront有効です（`-full`オプション不要）

---

## prod環境へのデプロイ

prod環境は、本番環境です。**慎重にデプロイしてください。**

### 前提条件

- prod環境用のPulumiスタックが初期化されていること（[pulumi-backend-setup.md](./pulumi-backend-setup.md)参照）
- GitHub SecretsにAWS認証情報が設定されていること（本番AWS）
- stag環境でのテストが完了していること

### 手動デプロイのみ

本番環境は**手動トリガーのみ**です。自動デプロイはありません。

### デプロイ手順

1. GitHubリポジトリの`Actions`タブを開く
2. `Deploy to Production`ワークフローを選択
3. `Run workflow`ボタンをクリック
4. デプロイ対象のタグ（例: `v1.0.0`）を選択
5. **確認**して実行

### ローカルから手動デプロイ（管理者向け）

```bash
# prod環境用の環境変数を設定
export PULUMI_BACKEND_URL=s3://pulumi-state-prod-{organization}
export AWS_PROFILE=prod

# プロジェクトルートで実行
cd infra/scripts
bash -c 'eval "$(devbox shellenv)" && ./deploy-prod.sh'
```

**注意:** prodは常にCloudFront有効です（`-full`オプション不要）

---

## デプロイフロー

### 全体のフロー

```
開発者ローカル（dev環境）
    ↓
Pull Request作成
    ↓
test環境へ自動デプロイ（プレビュー）
    ↓
コードレビュー & テスト
    ↓
mainブランチへマージ
    ↓
test環境へ自動デプロイ（最新版）
    ↓
releaseブランチ作成
    ↓
stag環境へ自動デプロイ
    ↓
stag環境でテスト & 検証
    ↓
タグ作成（例: v1.0.0）
    ↓
prod環境へ手動デプロイ
```

### CloudFrontキャッシュ無効化

CloudFrontを使用している環境（stag/prod、または dev/test の fullモード）では、デプロイ後にキャッシュが残る場合があります。

**自動無効化:**
デプロイスクリプトは自動的にCloudFrontのキャッシュを無効化しますが、反映に数分かかります。

**手動無効化:**
```bash
# CloudFront Distribution IDを取得
cd infra/frontend
bash -c 'eval "$(devbox shellenv)" && pulumi stack output distributionId'

# キャッシュ無効化
aws cloudfront create-invalidation \
  --distribution-id <DISTRIBUTION_ID> \
  --paths "/*"
```

---

## トラブルシューティング

### デプロイが失敗する

#### ケース1: AWS認証エラー

**エラーメッセージ:**
```
error: getting credentials: NoCredentialProviders
```

**解決方法:**
```bash
# AWS認証情報を確認
aws sts get-caller-identity

# 必要に応じて再設定
aws configure
```

#### ケース2: StackReferenceエラー

**エラーメッセージ:**
```
error: Stack 'organization/sample-infra-backend/dev' not found
```

**原因:** バックエンドスタックがデプロイされていない

**解決方法:**
1. バックエンドを先にデプロイ
2. スタック名が正しいか確認

#### ケース3: リソース名の競合

**エラーメッセージ:**
```
error: resource already exists
```

**原因:** 他のメンバーと同じユーザ名を使用している（dev環境）

**解決方法:**
異なるユーザ名を設定してください。

### デプロイ後にアクセスできない

#### ケース1: CloudFrontのキャッシュ

**症状:** デプロイ後も古いコンテンツが表示される

**解決方法:**
数分待つか、キャッシュを手動で無効化してください。

#### ケース2: S3 Website Hostingが有効になっていない

**症状:** 403 Forbiddenエラーが表示される

**解決方法:**
S3バケットポリシーを確認してください。

### GitHub Actionsのデプロイが失敗する

#### ケース1: AWS認証情報の設定ミス

**解決方法:**
GitHub SecretsのAWS認証情報を確認してください。

#### ケース2: Pulumiスタックが初期化されていない

**解決方法:**
[pulumi-backend-setup.md](./pulumi-backend-setup.md)の手順に従ってスタックを初期化してください。

---

## ベストプラクティス

### 1. dev環境は頻繁に削除する

dev環境は使わない時は削除して、AWSコストを削減しましょう。

```bash
pnpm run destroy:dev <あなたの名前>
```

### 2. CloudFrontは必要な時だけ有効化

dev/test環境では、通常は`min`モード（CloudFront無効）を使用してください。
本番と同等の動作確認が必要な場合のみ`-full`オプションを使用しましょう。

### 3. デプロイ前にローカルでテスト

本番環境へのデプロイ前に、必ずdev環境でテストしましょう。

### 4. stag環境で検証してからprodへ

本番環境へのデプロイ前に、必ずstag環境で動作確認を行いましょう。

---

## 参考リンク

- [環境セットアップガイド](./setup.md)
- [Pulumiバックエンド設定手順](./pulumi-backend-setup.md)
- [Pulumi公式ドキュメント](https://www.pulumi.com/docs/)
