import type { DynamicModule } from "@nestjs/common";
import { Module } from "@nestjs/common";
import type { ServerConfig } from "./config/server-config";
import type { GameStore } from "./games/game-store";
import { GameModule } from "./games/game-module";
import { HealthController } from "./runtime/health-controller";
import { RuntimeModule } from "./runtime/runtime-module";

@Module({})
class AppModule {
    static register(config: ServerConfig, store: GameStore): DynamicModule {
        return {
            controllers: [HealthController],
            imports: [
                RuntimeModule.register(config),
                GameModule.register(store),
            ],
            module: AppModule,
        };
    }
}

export { AppModule };
