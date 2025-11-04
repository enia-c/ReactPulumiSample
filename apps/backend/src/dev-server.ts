// backend/src/dev-server.ts

import cors from "cors";
import express from "express";
import { handler as helloHandler } from "./handlers/hello.js";
import { routes } from "./routes.js";

const app = express();
app.use(cors());
app.use(express.json());

// biome-ignore lint/suspicious/noExplicitAny: 外部ライブラリの型定義が不完全なため
const handlers: Record<string, any> = {
	hello: helloHandler,
};

// ルートを自動登録
Object.entries(routes).forEach(([key, config]) => {
	const method = config.method.toLowerCase() as "get" | "post";

	app[method](`/api${config.path}`, async (req, res) => {
		const handler = handlers[key];
		const event = {
			httpMethod: config.method,
			path: req.path,
			headers: req.headers,
			queryStringParameters: req.query,
			body: req.body ? JSON.stringify(req.body) : null,
		};

		try {
			const result = await handler(event);
			res
				.status(result.statusCode)
				.set(result.headers || {})
				.send(result.body);
		} catch (error) {
			console.error(error);
			res.status(500).json({ error: "Internal server error" });
		}
	});
});

const PORT = 3001;
app.listen(PORT, () => {
	console.log(`🚀 Dev server running on http://localhost:${PORT}/api`);
	console.log(`📍 Try: curl http://localhost:${PORT}/api/hello`);
});
