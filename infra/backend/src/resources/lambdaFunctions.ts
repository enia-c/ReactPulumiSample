import * as aws from "@pulumi/aws";
import * as pulumi from "@pulumi/pulumi";
import { routes } from "@sample/backend/routes";

interface LambdaFunctionsOptions {
	namePrefix: string;
	stack: string;
	lambdaRole: aws.iam.Role;
	api: aws.apigatewayv2.Api;
}

export function createLambdaFunctions(options: LambdaFunctionsOptions) {
	const { namePrefix, stack, lambdaRole, api } = options;

	// Pulumi Configからコードパスを取得
	const config = new pulumi.Config();
	const lambdaCodePath = config.require("lambdaCodePath");

	Object.entries(routes).forEach(([key, routeConfig]) => {
		const lambda = new aws.lambda.Function(`${namePrefix}-${key}`, {
			runtime: "nodejs20.x",
			handler: `handlers/${key}.handler`,
			role: lambdaRole.arn,
			code: new pulumi.asset.FileArchive(lambdaCodePath),
			environment: {
				variables: {
					STAGE: stack,
				},
			},
		});

		const integration = new aws.apigatewayv2.Integration(
			`${namePrefix}-${key}-integration`,
			{
				apiId: api.id,
				integrationType: "AWS_PROXY",
				integrationUri: lambda.invokeArn,
				payloadFormatVersion: "2.0",
			},
			{ dependsOn: [lambda] },
		);

		new aws.apigatewayv2.Route(
			`${namePrefix}-${key}-route`,
			{
				apiId: api.id,
				routeKey: `${routeConfig.method} ${routeConfig.path}`,
				target: pulumi.interpolate`integrations/${integration.id}`,
			},
			{ dependsOn: [integration] },
		);

		new aws.lambda.Permission(`${namePrefix}-${key}-permission`, {
			action: "lambda:InvokeFunction",
			function: lambda.name,
			principal: "apigateway.amazonaws.com",
			sourceArn: pulumi.interpolate`${api.executionArn}/*/*`,
		});
	});
}
