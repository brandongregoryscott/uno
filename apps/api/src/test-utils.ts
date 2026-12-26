import type { ServerConfig } from "./config/server-config";
import { loadConfig } from "./config/server-config";

const TEST_ORIGIN = "http://localhost:3637";

const testConfig = (overrides: Partial<ServerConfig> = {}): ServerConfig => ({
    ...loadConfig({}),
    allowedOrigins: [TEST_ORIGIN],
    host: "127.0.0.1",
    metricsHost: "127.0.0.1",
    metricsPort: 0,
    port: 0,
    ...overrides,
});

export { TEST_ORIGIN, testConfig };
