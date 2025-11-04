import * as aws from "@pulumi/aws";
import * as pulumi from "@pulumi/pulumi";

export interface CloudFrontOptions {
	namePrefix: string;
	bucket: aws.s3.Bucket;
}

export interface CloudFrontResult {
	oac: aws.cloudfront.OriginAccessControl;
	distribution: aws.cloudfront.Distribution;
}

export function createCloudFront(options: CloudFrontOptions): CloudFrontResult {
	const { namePrefix, bucket } = options;

	// CloudFront Origin Access Control (OAC)
	const oac = new aws.cloudfront.OriginAccessControl(`${namePrefix}-oac`, {
		name: `${namePrefix}-oac`,
		description: `OAC for ${namePrefix}`,
		originAccessControlOriginType: "s3",
		signingBehavior: "always",
		signingProtocol: "sigv4",
	});

	// CloudFront Distribution
	const distribution = new aws.cloudfront.Distribution(`${namePrefix}-cdn`, {
		enabled: true,
		defaultRootObject: "index.html",
		origins: [
			{
				originId: bucket.arn,
				domainName: bucket.bucketRegionalDomainName,
				originAccessControlId: oac.id,
			},
		],
		// index.html用の特別なキャッシュ設定（キャッシュしない）
		orderedCacheBehaviors: [
			{
				pathPattern: "index.html",
				targetOriginId: bucket.arn,
				viewerProtocolPolicy: "redirect-to-https",
				allowedMethods: ["GET", "HEAD"],
				cachedMethods: ["GET", "HEAD"],
				forwardedValues: {
					queryString: false,
					cookies: { forward: "none" },
				},
				minTtl: 0,
				defaultTtl: 0, // index.htmlはキャッシュしない
				maxTtl: 0,
				compress: true,
			},
		],
		// その他のファイル（JS/CSS/画像など）は長期キャッシュ
		defaultCacheBehavior: {
			targetOriginId: bucket.arn,
			viewerProtocolPolicy: "redirect-to-https",
			allowedMethods: ["GET", "HEAD", "OPTIONS"],
			cachedMethods: ["GET", "HEAD"],
			forwardedValues: {
				queryString: false,
				cookies: { forward: "none" },
			},
			minTtl: 0,
			defaultTtl: 86400, // 24時間
			maxTtl: 31536000, // 1年
			compress: true,
		},
		priceClass: "PriceClass_200", // 日本からのアクセス前提
		restrictions: {
			geoRestriction: {
				restrictionType: "none",
			},
		},
		viewerCertificate: {
			cloudfrontDefaultCertificate: true, // デフォルトドメイン使用
		},
		// SPAのルーティング対応（404を index.html にリダイレクト）
		customErrorResponses: [
			{
				errorCode: 404,
				responseCode: 200,
				responsePagePath: "/index.html",
				errorCachingMinTtl: 300,
			},
			{
				errorCode: 403,
				responseCode: 200,
				responsePagePath: "/index.html",
				errorCachingMinTtl: 300,
			},
		],
	});

	return {
		oac,
		distribution,
	};
}
