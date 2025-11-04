import * as aws from "@pulumi/aws";

export function createLambdaRole(namePrefix: string) {
	const lambdaRole = new aws.iam.Role(`${namePrefix}-lambda-role`, {
		assumeRolePolicy: JSON.stringify({
			Version: "2012-10-17",
			Statement: [
				{
					Action: "sts:AssumeRole",
					Principal: { Service: "lambda.amazonaws.com" },
					Effect: "Allow",
				},
			],
		}),
	});

	new aws.iam.RolePolicyAttachment(
		`${namePrefix}-lambda-basic`,
		{
			role: lambdaRole.name,
			policyArn: "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole",
		},
		{ dependsOn: [lambdaRole] },
	);

	return lambdaRole;
}
