import * as aws from "@pulumi/aws";
import * as pulumi from "@pulumi/pulumi";

export interface S3BucketOptions {
	namePrefix: string;
	enableCloudFront: boolean;
}

export interface S3BucketResult {
	bucket: aws.s3.Bucket;
	publicAccessBlock: aws.s3.BucketPublicAccessBlock;
}

export function createS3Bucket(options: S3BucketOptions): S3BucketResult {
	const { namePrefix, enableCloudFront } = options;

	// S3バケット作成
	const bucket = new aws.s3.Bucket(`${namePrefix}-frontend`, {
		bucket: `${namePrefix}-frontend`,
		forceDestroy: true, // dev環境は削除時にバケット内のファイルも削除
		// CloudFrontなしの場合はS3 Website Hostingを有効化
		website: !enableCloudFront
			? {
					indexDocument: "index.html",
					errorDocument: "index.html", // SPAのルーティング対応
				}
			: undefined,
	});

	// バケットのACL設定を有効化（S3BucketFolderでACLを使用するため）
	new aws.s3.BucketOwnershipControls(`${namePrefix}-frontend-ownership`, {
		bucket: bucket.id,
		rule: {
			objectOwnership: "BucketOwnerPreferred",
		},
	});

	// バケットのパブリックアクセスブロック設定
	const publicAccessBlock = new aws.s3.BucketPublicAccessBlock(
		`${namePrefix}-frontend-pab`,
		{
			bucket: bucket.id,
			// CloudFrontなしの場合はパブリックアクセスを許可
			blockPublicAcls: enableCloudFront,
			blockPublicPolicy: enableCloudFront,
			ignorePublicAcls: enableCloudFront,
			restrictPublicBuckets: enableCloudFront,
		},
	);

	return {
		bucket,
		publicAccessBlock,
	};
}

export interface BucketPolicyOptions {
	namePrefix: string;
	bucket: aws.s3.Bucket;
	enableCloudFront: boolean;
	distributionArn?: pulumi.Output<string>;
	publicAccessBlock: aws.s3.BucketPublicAccessBlock;
}

export function createBucketPolicy(
	options: BucketPolicyOptions,
): aws.s3.BucketPolicy {
	const {
		namePrefix,
		bucket,
		enableCloudFront,
		distributionArn,
		publicAccessBlock,
	} = options;

	// S3バケットポリシー - CloudFront有効時はCloudFrontからのアクセスのみ許可、無効時はパブリックアクセスを許可
	const bucketPolicy = new aws.s3.BucketPolicy(
		`${namePrefix}-frontend-policy`,
		{
			bucket: bucket.id,
			policy:
				enableCloudFront && distributionArn
					? pulumi
							.all([bucket.arn, distributionArn])
							.apply(([bucketArn, distArn]) =>
								JSON.stringify({
									Version: "2012-10-17",
									Statement: [
										{
											Sid: "AllowCloudFrontServicePrincipal",
											Effect: "Allow",
											Principal: {
												Service: "cloudfront.amazonaws.com",
											},
											Action: "s3:GetObject",
											Resource: `${bucketArn}/*`,
											Condition: {
												StringEquals: {
													"AWS:SourceArn": distArn,
												},
											},
										},
									],
								}),
							)
					: bucket.arn.apply((bucketArn) =>
							JSON.stringify({
								Version: "2012-10-17",
								Statement: [
									{
										Sid: "PublicReadGetObject",
										Effect: "Allow",
										Principal: "*",
										Action: "s3:GetObject",
										Resource: `${bucketArn}/*`,
									},
								],
							}),
						),
		},
		{ dependsOn: [publicAccessBlock] },
	);

	return bucketPolicy;
}
