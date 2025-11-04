// biome-ignore lint/correctness/noUnusedFunctionParameters: 理由を書く
// biome-ignore lint/suspicious/noExplicitAny: 外部ライブラリの型定義が不完全なため
export const handler = async (event: any) => {
	return {
		statusCode: 200,
		headers: {
			"Content-Type": "application/json",
		},
		body: JSON.stringify({
			message: "Hello from Lambda!",
			timestamp: new Date().toISOString(),
		}),
	};
};
