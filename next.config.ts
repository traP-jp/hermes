import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	output: "standalone",
	reactStrictMode: true,
	experimental: {
		authInterrupts: true,
	},
	images: {
		unoptimized: true,
	},
	webpack: config => {
		// Exclude mocks from production build
		if (process.env.NODE_ENV === "production") {
			config.resolve.alias = {
				...config.resolve.alias,
				"@/mocks": false,
				"./mocks/server": false,
			};
		}
		return config;
	},
};

export default nextConfig;
