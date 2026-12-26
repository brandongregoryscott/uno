import { isString } from "lodash-es";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";

describe("API bundle", () => {
    it("serves metrics from the standalone production bundle without node_modules", async () => {
        const root = resolve(import.meta.dirname, "../../..");

        execFileSync("npm", ["run", "build", "--workspace=@uno/api"], {
            cwd: root,
            stdio: "pipe",
        });

        const directory = await mkdtemp(
            resolve(tmpdir(), "uno-metrics-bundle-")
        );

        await copyFile(
            resolve(root, "apps/api/dist/server.js"),
            resolve(directory, "server.mjs")
        );

        const reserved = createServer();

        reserved.listen(0, "127.0.0.1");
        await once(reserved, "listening");

        const address = reserved.address();

        if (address == null || isString(address)) {
            throw new Error("No metrics port");
        }

        await new Promise<void>((resolve) => reserved.close(() => resolve()));

        // This directory has only the bundle, matching the runtime image's packaging.
        const child = spawn(process.execPath, ["server.mjs"], {
            cwd: directory,
            env: {
                ...process.env,
                HOST: "127.0.0.1",
                METRICS_HOST: "127.0.0.1",
                METRICS_PORT: String(address.port),
                NODE_PATH: "",
                PORT: "0",
            },
            stdio: ["ignore", "pipe", "pipe"],
        });
        const exited = once(child, "exit");
        let output = "";

        child.stdout.on("data", (chunk: Buffer) => {
            output += chunk.toString();
        });

        child.stderr.on("data", (chunk: Buffer) => {
            output += chunk.toString();
        });

        try {
            await vi.waitFor(
                () => expect(output).toContain("uno API listening"),
                {
                    timeout: 5000,
                }
            );

            const apiPort = /uno API listening on 127\.0\.0\.1:(\d+)/.exec(
                output
            )?.[1];

            const response = await fetch(
                `http://127.0.0.1:${address.port}/metrics`
            );
            const text = await response.text();
            const publicResponse = await fetch(
                `http://127.0.0.1:${apiPort}/metrics`
            );

            child.kill("SIGTERM");

            const [code] = await exited;

            expect(response.status).toBe(200);
            expect(text).toContain("process_resident_memory_bytes");
            expect(publicResponse.status).toBe(404);
            expect(code, output).toBe(0);
        } finally {
            if (child.exitCode == null && child.signalCode == null) {
                child.kill("SIGKILL");
                await exited;
            }

            await rm(directory, { force: true, recursive: true });
        }
    }, 15_000);
});
