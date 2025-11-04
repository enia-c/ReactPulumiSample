import { useState } from "react";
import { config } from "./config";

function App() {
	const [message, setMessage] = useState("");
	const [loading, setLoading] = useState(false);

	const callApi = async () => {
		setLoading(true);
		try {
			const response = await fetch(`${config.apiEndpoint}/hello`);
			const data = await response.json();
			setMessage(data.message);
		} catch (error) {
			console.error("API Error:", error);
			setMessage("Error calling API");
		} finally {
			setLoading(false);
		}
	};

	return (
		<div style={{ padding: "2rem", fontFamily: "sans-serif" }}>
			<h1>Lambda API Test</h1>
			{/** biome-ignore lint/a11y/useButtonType: サンプルのため */}
			<button
				onClick={callApi}
				disabled={loading}
				style={{
					padding: "0.5rem 1rem",
					fontSize: "1rem",
					cursor: loading ? "not-allowed" : "pointer",
				}}
			>
				{loading ? "Loading..." : "Call API"}
			</button>
			{message && (
				<div style={{ marginTop: "1rem", padding: "1rem", background: "#f0f0f0" }}>
					<strong>Response:</strong> {message}
				</div>
			)}
		</div>
	);
}

export default App;
