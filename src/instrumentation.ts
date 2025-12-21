export async function register() {
	// Skip MSW in production unless explicitly enabled
	if (
		process.env.NODE_ENV === "production" &&
		process.env.NEXT_PUBLIC_API_MOCKING !== "enabled"
	) {
		return;
	}

	if (process.env.NEXT_RUNTIME === "nodejs") {
		const { server } = await import("./mocks/server");
		server.listen({
			onUnhandledRequest: "bypass",
		});
		console.log("[instrumentation] MSW server initialized");
	}
}
