import * as path from "node:path";
import type * as aws from "@pulumi/aws";
import * as synced from "@pulumi/synced-folder";

export interface DeployOptions {
	namePrefix: string;
	bucket: aws.s3.Bucket;
	enableCloudFront: boolean;
	bucketPolicy: aws.s3.BucketPolicy;
}

export function deployFrontend(options: DeployOptions): void {
	const { namePrefix, bucket, enableCloudFront, bucketPolicy } = options;

	// フロントエンドのビルド成果物をS3にアップロード
	const frontendPath = path.join(__dirname, "../../apps/frontend/dist");

	// distディレクトリ内の全ファイルをS3にアップロード
	new synced.S3BucketFolder(
		`${namePrefix}-frontend-sync`,
		{
			path: frontendPath,
			bucketName: bucket.bucket,
			acl: enableCloudFront ? "private" : "public-read",
		},
		{ dependsOn: [bucketPolicy] },
	);
}
