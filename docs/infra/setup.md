# 開発環境セットアップガイド

このドキュメントでは、sample-infraプロジェクトの開発環境をセットアップする手順を説明します。

## 目次

1. [前提条件](#前提条件)
2. [初回セットアップ](#初回セットアップ)
3. [Pulumiスタックの初期化](#pulumiスタックの初期化)
4. [設定の確認](#設定の確認)
5. [次のステップ](#次のステップ)

---

## 前提条件

開発環境をセットアップする前に、以下がインストールされていることを確認してください。

### 必須ツール

1. **devbox**
   - プロジェクトで使用する全てのツール（Node.js、pnpm、Pulumiなど）を管理
   - インストール方法: https://www.jetpack.io/devbox/docs/installing_devbox/

2. **AWS CLI**
   - AWS認証情報の設定に必要
   - インストール方法: https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html

3. **Git**
   - ソースコード管理
   - インストール方法: https://git-scm.com/book/en/v2/Getting-Started-Installing-Git

### AWS認証情報の設定

開発AWSアカウントへのアクセス権限が必要です。

```bash
# AWS CLIの設定
aws configure

# または、環境変数で設定
export AWS_ACCESS_KEY_ID=<your-access-key>
export AWS_SECRET_ACCESS_KEY=<your-secret-key>
export AWS_REGION=ap-northeast-1
```

**確認方法:**
```bash
aws sts get-caller-identity
```

正しく設定されていれば、AWSアカウント情報が表示されます。

---

## 初回セットアップ

### 1. リポジトリのクローン

```bash
git clone <repository-url>
cd sample
```

### 2. 依存関係のインストール

プロジェクトルートで以下を実行：

```bash
# pnpmを使用して全ての依存関係をインストール
pnpm install
```

これにより、以下がインストールされます：
- フロントエンド（React）の依存関係
- バックエンド（Lambda）の依存関係
- インフラ（Pulumi）の依存関係

---

## Pulumiスタックの初期化

dev環境用のPulumiスタックを初期化します。

### Backend スタックの初期化

```bash
cd infra/backend

# ローカルバックエンドにログイン
bash -c 'eval "$(devbox shellenv)" && pulumi login file://../.pulumi-local'

# devスタックを作成
bash -c 'eval "$(devbox shellenv)" && pulumi stack init dev'

# AWS リージョンを設定
bash -c 'eval "$(devbox shellenv)" && pulumi config set aws:region ap-northeast-1'

# ユーザ名を設定（あなたの名前に置き換えてください）
bash -c 'eval "$(devbox shellenv)" && pulumi config set sample-infra-backend:userName <あなたの名前>'
```

**例:**
```bash
bash -c 'eval "$(devbox shellenv)" && pulumi config set sample-infra-backend:userName enia'
```

### Frontend スタックの初期化

```bash
cd ../frontend

# ローカルバックエンドにログイン
bash -c 'eval "$(devbox shellenv)" && pulumi login file://../.pulumi-local'

# devスタックを作成
bash -c 'eval "$(devbox shellenv)" && pulumi stack init dev'

# AWS リージョンを設定
bash -c 'eval "$(devbox shellenv)" && pulumi config set aws:region ap-northeast-1'

# ユーザ名を設定（あなたの名前に置き換えてください）
bash -c 'eval "$(devbox shellenv)" && pulumi config set sample-infra-frontend:userName <あなたの名前>'

# モードを設定（CloudFront無効）
bash -c 'eval "$(devbox shellenv)" && pulumi config set sample-infra-frontend:mode min'
```

**例:**
```bash
bash -c 'eval "$(devbox shellenv)" && pulumi config set sample-infra-frontend:userName enia'
```

---

## 設定の確認

### Pulumiスタック一覧の確認

```bash
cd infra/backend
bash -c 'eval "$(devbox shellenv)" && pulumi stack ls'
```

**期待される出力:**
```
NAME   LAST UPDATE  RESOURCE COUNT
dev*   n/a          n/a
```

### Pulumi設定の確認

```bash
# backend設定の確認
cd infra/backend
bash -c 'eval "$(devbox shellenv)" && pulumi config'
```

**期待される出力:**
```
KEY                              VALUE
aws:region                       ap-northeast-1
sample-infra-backend:userName    enia
```

```bash
# frontend設定の確認
cd infra/frontend
bash -c 'eval "$(devbox shellenv)" && pulumi config'
```

**期待される出力:**
```
KEY                               VALUE
aws:region                        ap-northeast-1
sample-infra-frontend:userName    enia
sample-infra-frontend:mode        min
```

---

## ディレクトリ構造の確認

セットアップが完了すると、以下のような構造になります：

```
sample/
├── apps/
│   ├── backend/          # バックエンドアプリケーション（Lambda）
│   └── frontend/         # フロントエンドアプリケーション（React）
├── infra/
│   ├── .pulumi-local/    # ローカルPulumiバックエンド（Git管理対象外）
│   ├── backend/
│   │   ├── Pulumi.yaml
│   │   └── Pulumi.dev.yaml   # 作成されたdev設定ファイル
│   └── frontend/
│       ├── Pulumi.yaml
│       └── Pulumi.dev.yaml   # 作成されたdev設定ファイル
├── package.json
└── pnpm-workspace.yaml
```

---

## 次のステップ

セットアップが完了したら、以下を実行してデプロイしてみましょう：

```bash
# プロジェクトルートに移動
cd /path/to/sample

# dev環境へデプロイ
pnpm run deploy:dev <あなたの名前>
```

詳細は [deployment.md](./deployment.md) を参照してください。

---

## トラブルシューティング

### devboxコマンドが見つからない

**原因:** devboxがインストールされていない

**解決方法:**
1. https://www.jetpack.io/devbox/docs/installing_devbox/ の手順に従ってインストール
2. シェルを再起動

### AWS認証エラー

**エラーメッセージ:**
```
error: getting credentials: NoCredentialProviders
```

**解決方法:**
```bash
# AWS認証情報を設定
aws configure

# または環境変数で設定
export AWS_ACCESS_KEY_ID=<your-access-key>
export AWS_SECRET_ACCESS_KEY=<your-secret-key>
```

### Pulumiスタックが既に存在する

**エラーメッセージ:**
```
error: stack 'dev' already exists
```

**解決方法:**
既存のスタックを使用するか、別のスタック名を使用してください：

```bash
# 既存のスタックを選択
bash -c 'eval "$(devbox shellenv)" && pulumi stack select dev'

# または、既存のスタックを削除して再作成
bash -c 'eval "$(devbox shellenv)" && pulumi stack rm dev'
bash -c 'eval "$(devbox shellenv)" && pulumi stack init dev'
```

### userName設定エラー

**エラーメッセージ:**
```
error: Missing required configuration variable 'sample-infra-backend:userName'
```

**解決方法:**
```bash
cd infra/backend
bash -c 'eval "$(devbox shellenv)" && pulumi config set sample-infra-backend:userName <あなたの名前>'
```

---

## 参考リンク

- [Pulumi公式ドキュメント](https://www.pulumi.com/docs/)
- [devbox公式ドキュメント](https://www.jetpack.io/devbox/docs/)
- [AWS CLI設定ガイド](https://docs.aws.amazon.com/cli/latest/userguide/cli-chap-configure.html)
