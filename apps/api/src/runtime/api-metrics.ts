import type { RequestHandler } from "express";
import {
    collectDefaultMetrics,
    Histogram,
    Registry,
} from "@prometheus-io/client";
import express from "express";
import { isString } from "lodash-es";

const METHODS = new Set([
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "HEAD",
    "OPTIONS",
]);

/** Application-scoped metrics, served independently of the public API. */
class ApiMetrics {
    readonly app = express();

    readonly handle: RequestHandler;

    readonly registry = new Registry();

    constructor() {
        collectDefaultMetrics({ register: this.registry });

        const duration = new Histogram({
            buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
            help: "Completed HTTP request duration in seconds.",
            labelNames: ["method", "route", "status_code"] as const,
            name: "http_request_duration_seconds",
            registers: [this.registry],
        });

        this.handle = (request, response, next) => {
            if (request.path === "/health") {
                next();

                return;
            }

            const start = process.hrtime.bigint();

            response.once("finish", () => {
                const route = (request.route as { path?: unknown } | undefined)
                    ?.path;

                duration.observe(
                    {
                        method: METHODS.has(request.method)
                            ? request.method
                            : "OTHER",
                        route: isString(route) ? route : "__unmatched__",
                        status_code: String(response.statusCode),
                    },
                    Number(process.hrtime.bigint() - start) / 1e9
                );
            });

            next();
        };

        this.app.disable("x-powered-by");
        this.app.disable("etag");
        this.app.enable("case sensitive routing");
        this.app.enable("strict routing");

        this.app.get("/metrics", async (_request, response) => {
            try {
                response
                    .set("Content-Type", this.registry.contentType)
                    .send(await this.registry.metrics());
            } catch {
                response.sendStatus(500);
            }
        });

        this.app.use((_request, response) => {
            response.sendStatus(404);
        });
    }
}

export { ApiMetrics };
