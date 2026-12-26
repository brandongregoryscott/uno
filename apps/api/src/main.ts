import { loadConfig } from "./config/server-config";
import { logger } from "./logger";
import { startApp } from "./runtime/start-app";

try {
    const config = loadConfig(process.env);
    const app = await startApp(config);

    logger.info(
        { event: "listening", host: config.host, port: app.port },
        `uno API listening on ${config.host}:${app.port}`
    );

    let stopping = false;

    for (const signal of ["SIGINT", "SIGTERM"] as const) {
        process.once(signal, () => {
            if (stopping) {
                return;
            }

            stopping = true;
            logger.info({ event: "stopping", signal }, "API stopping");
            void app
                .close()
                .then(() => {
                    logger.info({ event: "stopped" }, "API stopped");
                    process.exit(0);
                })
                .catch((error: unknown) => {
                    logger.fatal(
                        { err: error, event: "shutdown-failed" },
                        "API shutdown failed"
                    );
                    process.exit(1);
                });
        });
    }
} catch (error) {
    logger.fatal({ err: error, event: "startup-failed" }, "API startup failed");
    process.exitCode = 1;
}
