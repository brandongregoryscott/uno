import type { DynamicModule } from "@nestjs/common";
import { Module } from "@nestjs/common";
import type { ServerConfig } from "../config/server-config";
import type { GameStore } from "./game-store";
import { ConnectionManager } from "../realtime/connection-manager";
import { SERVER_CONFIG } from "../runtime/runtime-module";
import { GameController } from "./game-controller";
import { RoomService } from "./room-service";

const GAME_STORE = Symbol("GameStore");

@Module({})
class GameModule {
    static register(store: GameStore): DynamicModule {
        return {
            controllers: [GameController],
            module: GameModule,
            providers: [
                { provide: GAME_STORE, useValue: store },
                {
                    inject: [SERVER_CONFIG],
                    provide: ConnectionManager,
                    useFactory: (config: ServerConfig) =>
                        new ConnectionManager(config),
                },
                {
                    inject: [SERVER_CONFIG, GAME_STORE, ConnectionManager],
                    provide: RoomService,
                    useFactory: (
                        config: ServerConfig,
                        gameStore: GameStore,
                        connections: ConnectionManager
                    ) => new RoomService(config, gameStore, connections),
                },
            ],
        };
    }
}

export { GameModule };
