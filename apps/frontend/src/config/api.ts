const API_ENDPOINTS = {
	development: "http://localhost:3001/api",
	production: import.meta.env.VITE_API_ENDPOINT || "",
};

export const API_BASE_URL = API_ENDPOINTS[import.meta.env.MODE as keyof typeof API_ENDPOINTS];
