import * as aws from "@pulumi/aws";

export function createApiGateway(namePrefix: string, stack: string) {
	const api = new aws.apigatewayv2.Api(`${namePrefix}-api`, {
		protocolType: "HTTP",
		corsConfiguration: {
			allowOrigins: stack === "production" ? ["https://yourdomain.com"] : ["*"],
			allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
			allowHeaders: ["*"],
		},
	});

	const stage = new aws.apigatewayv2.Stage(`${namePrefix}-stage`, {
		apiId: api.id,
		name: "$default",
		autoDeploy: true,
	});

	return { api, stage };
}
