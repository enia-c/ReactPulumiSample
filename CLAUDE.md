# 開発環境ルール

## 目次
- [コマンド実行時の必須ルール]


## コマンド実行時の必須ルール
このプロジェクトはdevboxを使用しています。

Node.js、pnpm、Python、awscli、pulumiなど、devboxでインストールされたツールを使用する際は、
**必ず以下の形式でコマンドを実行してください**:
```bash
bash -c 'eval "$(devbox shellenv)" && '
```

## 実行例

### 良い例 ✅
```bash
bash -c 'eval "$(devbox shellenv)" && node --version'
bash -c 'eval "$(devbox shellenv)" && pnpm install'
bash -c 'eval "$(devbox shellenv)" && python script.py'
bash -c 'eval "$(devbox shellenv)" && pulumi up'
bash -c 'eval "$(devbox shellenv)" && awslocal s3 ls'
```

### 悪い例 ❌
```bash
node --version  # ホストOSで実行されてしまう
pnpm install    # devbox環境外で実行される
```

## 対象となるコマンド

以下のコマンドは全てdevbox環境内で実行する必要があります:
- `node`, `npm`, `pnpm`
- `python`, `pip`
- `pulumi`
- `aws`, `awslocal`
- `localstack`

## 理由

devboxで管理されているツールのバージョンと、ホストOSのバージョンが異なる可能性があるため、
必ずdevbox環境内で実行することで、チーム全体で環境を統一します。