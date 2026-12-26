import type { DynamicModule } from "@nestjs/common";
import { Global, Module } from "@nestjs/common";
import type { ServerConfig } from "../config/server-config";
import { ApiMetrics } from "./api-metrics";

const SERVER_CONFIG = Symbol("ServerConfig");

@Global()
@Module({})
class RuntimeModule {
    static register(config: ServerConfig): DynamicModule {
        return {
            exports: [SERVER_CONFIG, ApiMetrics],
            module: RuntimeModule,
            providers: [
                { provide: SERVER_CONFIG, useValue: config },
                { provide: ApiMetrics, useFactory: () => new ApiMetrics() },
            ],
        };
    }
}

export { RuntimeModule, SERVER_CONFIG };
