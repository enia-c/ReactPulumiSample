import * as pulumi from "@pulumi/pulumi";
import { createCloudFront } from "./resources/cloudfront";
import { deployFrontend } from "./resources/deploy";
import { createBucketPolicy, createS3Bucket } from "./resources/s3";

// Pulumi情報の取得
const config = new pulumi.Config();
const projectName = pulumi.getProject(); // SystemName
const stack = pulumi.getStack(); // dev, test, stag, prod
const mode = config.get("mode") || "min"; // min(開発用の最小構成) or full(ほぼ本番と同等)

// dev スタックの場合はユーザ名必須
const userName = stack === "dev" ? config.require("userName") : "";

// AWSリージョンの取得
const awsConfig = new pulumi.Config("aws");
const region = awsConfig.get("region") || "ap-northeast-1";

// リソース名プレフィックスの構築
// dev: sample-infra-enia-dev
// test/stag/prod: sample-infra-test, sample-infra-stag, sample-infra-prod
const namePrefix = userName
	? `${projectName}-${userName}-${stack}`
	: `${projectName}-${stack}`;

// CloudFrontを有効にするか
// stag/prod: 常に有効
// dev/test: modeで制御（minなら無効、fullなら有効）
const enableCloudFront =
	stack === "stag" || stack === "prod" ? true : mode === "full";

// ========================================
// Backend Stack Reference
// ========================================

// バックエンドスタックからAPI URLを取得
// organization/sample-infra-backend/dev のような形式で参照
const backendStack = new pulumi.StackReference(
	`organization/sample-infra-backend/${stack}`,
);
const backendApiUrl = backendStack.getOutput("apiUrl");

// ========================================
// Frontend (S3 + CloudFront)
// ========================================

// S3バケット作成
const { bucket, publicAccessBlock } = createS3Bucket({
	namePrefix,
	enableCloudFront,
});

// CloudFront Distribution作成（CloudFront有効時のみ）
const cloudfront = enableCloudFront
	? createCloudFront({
			namePrefix,
			bucket,
		})
	: undefined;

// S3バケットポリシー作成（CloudFront作成後）
const bucketPolicy = createBucketPolicy({
	namePrefix,
	bucket,
	enableCloudFront,
	distributionArn: cloudfront?.distribution.arn,
	publicAccessBlock,
});

// フロントエンドをデプロイ
deployFrontend({
	namePrefix,
	bucket,
	enableCloudFront,
	bucketPolicy,
});

// ========================================
// Outputs
// ========================================

export const stackName = stack;
export const bucketName = bucket.id;
export const cdnUrl =
	enableCloudFront && cloudfront
		? pulumi.interpolate`https://${cloudfront.distribution.domainName}`
		: pulumi.interpolate`http://${bucket.bucket}.s3-website-${region}.amazonaws.com`;
export const distributionId = cloudfront?.distribution.id;
export const apiUrl = backendApiUrl; // バックエンドから取得したAPI URLを再エクスポート
