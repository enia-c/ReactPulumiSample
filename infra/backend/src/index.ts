import * as pulumi from "@pulumi/pulumi";
import { createApiGateway } from "./resources/apiGateway";
import { createLambdaFunctions } from "./resources/lambdaFunctions";
import { createLambdaRole } from "./resources/lambdaRole";

// Pulumi情報の取得
const config = new pulumi.Config();
const projectName = pulumi.getProject(); // SystemName
const stack = pulumi.getStack(); // dev, test, stag, prod

// dev スタックの場合はユーザ名必須
const userName = stack === "dev" ? config.require("userName") : "";

// リソース名プレフィックスの構築
// dev: sample-infra-enia-dev
// test/stag/prod: sample-infra-test, sample-infra-stag, sample-infra-prod
const namePrefix = userName
	? `${projectName}-${userName}-${stack}`
	: `${projectName}-${stack}`;

// ========================================
// Backend (Lambda + API Gateway)
// ========================================
const lambdaRole = createLambdaRole(namePrefix);
const { api } = createApiGateway(namePrefix, stack);

// Lambda関数とルーティング
createLambdaFunctions({
	namePrefix,
	stack,
	lambdaRole,
	api,
});

// ========================================
// Outputs
// ========================================

export const apiUrl = pulumi.interpolate`${api.apiEndpoint}`;
export const stackName = stack;
