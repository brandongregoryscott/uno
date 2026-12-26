import { describe, expect, it } from "vitest";
import { loadConfig } from "./server-config";

describe("metrics configuration", () => {
    it("defaults to a private native listener", () => {
        const config = loadConfig({});

        expect(config).toMatchObject({
            metricsHost: "127.0.0.1",
            metricsPort: 9465,
        });
    });

    it("accepts explicit listener settings", () => {
        const config = loadConfig({
            METRICS_HOST: "0.0.0.0",
            METRICS_PORT: "9466",
        });

        expect(config).toMatchObject({
            metricsHost: "0.0.0.0",
            metricsPort: 9466,
        });
    });

    it.each(["-1", "65536", "1.5", "invalid"])(
        "rejects invalid metrics port %s",
        (value) => {
            const parse = () => loadConfig({ METRICS_PORT: value });

            expect(parse).toThrow();
        }
    );
});
