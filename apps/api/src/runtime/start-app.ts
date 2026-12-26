import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { createServer } from "node:http";
import type { ServerConfig } from "../config/server-config";
import type { GameStore } from "../games/game-store";
import type { RoomService } from "../games/room-service";
import { createApp } from "../app";
import { InMemoryGameStore } from "../games/game-store";

type App = {
    close(): Promise<void>;
    metricsPort: number;
    port: number;
    rooms: RoomService;
};

const startApp = async (
    config: ServerConfig,
    store: GameStore = new InMemoryGameStore()
): Promise<App> => {
    const { connections, metrics, nest, rooms } = await createApp(
        config,
        store
    );
    const server: Server = nest.getHttpServer();
    const metricsServer = createServer(metrics.app);

    connections.attach(rooms);

    const sweepTimer = setInterval(() => rooms.sweep(), config.sweepIntervalMs);

    let closing: Promise<void> | undefined;

    const close = () =>
        (closing ??= (async () => {
            clearInterval(sweepTimer);
            rooms.dispose();
            connections.dispose();

            await Promise.all(
                [server, metricsServer].map(
                    (listener) =>
                        new Promise<void>((resolve) => {
                            listener.close(() => resolve());

                            listener.closeAllConnections();
                        })
                )
            );

            await nest.close();
        })());

    const listen = (listener: Server, port: number, host: string) =>
        new Promise<void>((resolve, reject) => {
            listener.once("error", reject);

            listener.listen(port, host, () => {
                listener.off("error", reject);
                resolve();
            });
        });

    try {
        await listen(server, config.port, config.host);
        await listen(metricsServer, config.metricsPort, config.metricsHost);
    } catch (error) {
        await close();
        throw error;
    }

    return {
        close,
        metricsPort: (metricsServer.address() as AddressInfo).port,
        port: (server.address() as AddressInfo).port,
        rooms,
    };
};

export type { App };
export { startApp };
