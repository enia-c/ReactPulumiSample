# Git セットアップガイド

このドキュメントでは、プロジェクトに参加する新メンバーがGitとGitHubを設定する手順を説明します。

## 目次

1. [前提条件](#前提条件)
2. [Git設定](#git設定)
3. [GitHubアクセストークンの作成](#githubアクセストークンの作成)
4. [リポジトリのクローン](#リポジトリのクローン)
5. [認証情報の保存](#認証情報の保存)
6. [動作確認](#動作確認)
7. [トラブルシューティング](#トラブルシューティング)

---

## 前提条件

- devboxがインストール済み
- GitHubアカウントを持っている
- このリポジトリへのアクセス権限がある

---

## Git設定

### 1. ユーザー名とメールアドレスの設定

プロジェクトディレクトリで以下を実行：

```bash
# devbox環境に入る
devbox shell

# Gitユーザー名を設定（GitHubのユーザー名）
git config user.name "your-github-username"

# GitHubのプライバシー保護用メールアドレスを設定
git config user.email "12345678+your-username@users.noreply.github.com"
```

### プライバシー保護用メールアドレスの確認方法

1. GitHub.com にログイン
2. 右上のアイコン → **Settings**
3. 左メニュー → **Emails**
4. **Keep my email addresses private** をチェック
5. 表示される `ID+username@users.noreply.github.com` をコピー

---

## GitHubアクセストークンの作成

GitHubへのpush/pullには**Personal Access Token (PAT)** が必要です。

### 1. GitHub Settings を開く

- 右上のアイコン → **Settings**

### 2. Developer settings を開く

- 左下の **Developer settings** をクリック

### 3. Fine-grained tokens を作成

- **Personal access tokens** → **Fine-grained tokens**
- **Generate new token** をクリック

### 4. トークンの設定

```
Token name: ReactPulumiSample Development
Description: Development access for ReactPulumiSample
Expiration: 90 days (推奨)

Resource owner: (あなたのアカウント)
```

### 5. Repository access

```
● Only select repositories
  └ Select repositories: ReactPulumiSample
```

### 6. Repository permissions

```
Permissions:
- Contents: Read and write
- Metadata: Read-only (自動選択)
```

### 7. Generate token

- **Generate token** をクリック
- 表示されたトークン (`github_pat_xxxxx...`) を**安全な場所にコピー**

⚠️ **重要**: このトークンは一度しか表示されません！

---

## リポジトリのクローン

```bash
# devbox環境に入る
devbox shell

# リポジトリをクローン
git clone https://github.com/enia-c/ReactPulumiSample.git
cd ReactPulumiSample

# ユーザー設定（プロジェクト単位）
git config user.name "your-github-username"
git config user.email "12345678+your-username@users.noreply.github.com"
```

---

## 認証情報の保存

毎回トークンを入力するのは面倒なので、認証情報を保存します。

### 1. Credential Helperを設定

```bash
git config credential.helper store
```

### 2. 初回push/pullで認証情報を保存

次回のpushまたはpullで認証情報を入力すると、自動的に保存されます。

例えば、テストブランチで試す：

```bash
# テストブランチを作成
git checkout -b test/setup-check

# 何か変更を加える
echo "# Setup test" > setup-test.txt
git add setup-test.txt
git commit -m "Test: verify git setup"

# pushする（認証情報を入力）
GIT_ASKPASS= GIT_TERMINAL_PROMPT=1 git push -u origin test/setup-check
```

ここで：
- `Username for 'https://github.com':` → GitHubユーザー名
- `Password for 'https://github.com':` → コピーしたトークン (`github_pat_xxxxx...`)

### 3. クリーンアップ

```bash
# mainに戻る
git checkout main

# テストブランチを削除
git branch -D test/setup-check
git push origin --delete test/setup-check
```

### 4. 次回から自動

次回からは認証情報の入力なしで、通常通り使えます：

```bash
git pull
git push
```

---

## 動作確認

設定が正しく完了しているか確認：

```bash
# ユーザー設定の確認
git config user.name
git config user.email

# リモートリポジトリの確認
git remote -v

# Credential Helperの確認
git config credential.helper
```

期待される結果：
```
# user.name
your-github-username

# user.email
12345678+your-username@users.noreply.github.com

# remote -v
origin  https://github.com/enia-c/ReactPulumiSample.git (fetch)
origin  https://github.com/enia-c/ReactPulumiSample.git (push)

# credential.helper
store
```

---

## トラブルシューティング

### エラー: `Missing or invalid credentials`

**原因:** VSCodeのGit認証ヘルパーが干渉している

**解決方法:**

```bash
GIT_ASKPASS= GIT_TERMINAL_PROMPT=1 git push
```

### 認証情報をリセットしたい

```bash
rm ~/.git-credentials
```

次回のpush/pullで再度入力を求められます。

### トークンの有効期限が切れた

1. GitHubで新しいトークンを生成（同じ手順）
2. 認証情報をリセット: `rm ~/.git-credentials`
3. 次回のpush/pullで新しいトークンを入力

### SSH認証に切り替えたい（推奨）

長期的にはSSH認証がより安全で便利です。設定方法は別途ドキュメントを参照してください。

---

## セキュリティに関する注意

### ✅ 良い習慣

- Fine-grained tokensを使う（このリポジトリだけにアクセス）
- トークンに有効期限を設定する（90日推奨）
- トークンを他人に共有しない
- `~/.git-credentials` のパーミッションを確認: `chmod 600 ~/.git-credentials`

### ❌ やってはいけないこと

- トークンをコードにコミットしない
- トークンをSlackなどで送信しない
- Classic tokenを使わない（全リポジトリにアクセスできてしまう）
- リモートURLにトークンを含めない（`git remote -v`で見える）

---

## 参考資料

- [GitHubドキュメント: Personal Access Tokens](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/creating-a-personal-access-token)
- [GitHubドキュメント: Git Credential Storage](https://git-scm.com/book/en/v2/Git-Tools-Credential-Storage)
