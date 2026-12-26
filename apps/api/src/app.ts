import "reflect-metadata";
import type { RequestHandler } from "express";
import { NestFactory } from "@nestjs/core";
import { ExpressAdapter } from "@nestjs/platform-express";
import express from "express";
import type { ServerConfig } from "./config/server-config";
import type { GameStore } from "./games/game-store";
import { AppModule } from "./app-module";
import { ApiException } from "./controllers/api-exception";
import { ControllerExceptionFilter } from "./controllers/controller-exception-filter";
import { InMemoryGameStore } from "./games/game-store";
import { RoomService } from "./games/room-service";
import { requestLogging } from "./logger";
import { ConnectionManager } from "./realtime/connection-manager";
import { ApiMetrics } from "./runtime/api-metrics";

const createApp = async (
    config: ServerConfig,
    store: GameStore = new InMemoryGameStore()
) => {
    const app = express();

    app.disable("x-powered-by");
    app.disable("etag");
    app.enable("case sensitive routing");
    app.enable("strict routing");
    app.set("trust proxy", config.trustProxy);
    app.use(requestLogging());

    const nest = await NestFactory.create(
        AppModule.register(config, store),
        new ExpressAdapter(app),
        { abortOnError: false, bodyParser: false, logger: false }
    );
    const metrics = nest.get(ApiMetrics);

    nest.use(metrics.handle);
    nest.enableCors({
        allowedHeaders: "Authorization, Content-Type",
        maxAge: 600,
        methods: "GET, POST",
        origin: config.allowedOrigins,
    });
    nest.use(
        express.json({
            inflate: false,
            limit: config.maxBodyBytes,
            type: () => true,
        })
    );
    nest.use(rejectHead);
    nest.useGlobalFilters(new ControllerExceptionFilter());

    try {
        await nest.init();
    } catch (error) {
        await nest.close();
        throw error;
    }

    return {
        connections: nest.get(ConnectionManager),
        metrics,
        nest,
        rooms: nest.get(RoomService),
    };
};

// Only health probes support HEAD; event streams require GET.
const rejectHead: RequestHandler = (request, _response, next) => {
    if (request.method === "HEAD" && request.path !== "/health") {
        throw ApiException.fromApiError("notFound");
    }

    next();
};

// eslint-disable-next-line collation/export-matches-filename -- app.ts is the usual name for the API entrypoint
export { createApp };
