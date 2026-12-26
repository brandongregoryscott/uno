import { isEmpty } from "lodash-es";
import { z } from "zod";

type ServerConfig = {
    allowedOrigins: string[];
    commandsPerSecond: number;
    createLimit: number;
    createWindowMs: number;
    finishedTtlMs: number;
    host: string;
    idleTtlMs: number;
    lobbyTtlMs: number;
    maxBodyBytes: number;
    maxGameMs: number;
    maxRooms: number;
    metricsHost: string;
    metricsPort: number;
    passwordAttemptLimit: number;
    passwordWindowMs: number;
    pingIntervalMs: number;
    port: number;
    rematchMs: number;
    roundResultsMs: number;
    sweepIntervalMs: number;
    trustProxy: boolean;
};

const MINUTE_MS = 60_000;

const SECOND_MS = 1000;

const booleanString = z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true");

const envSchema = z.object({
    ALLOWED_ORIGINS: z.string().default("http://localhost:3637"),
    COMMANDS_PER_SECOND: z.coerce.number().int().positive().default(20),
    CREATE_LIMIT_PER_HOUR: z.coerce.number().int().positive().default(5),
    FINISHED_TTL_MINUTES: z.coerce.number().positive().default(10),
    HOST: z.string().default("0.0.0.0"),
    IDLE_TTL_MINUTES: z.coerce.number().positive().default(15),
    LOBBY_TTL_MINUTES: z.coerce.number().positive().default(30),
    MAX_GAME_MINUTES: z.coerce.number().positive().default(180),
    MAX_ROOMS: z.coerce.number().int().positive().default(50),
    METRICS_HOST: z.string().min(1).default("127.0.0.1"),
    METRICS_PORT: z.coerce.number().int().min(0).max(65535).default(9465),
    PASSWORD_ATTEMPTS_PER_10_MINUTES: z.coerce
        .number()
        .int()
        .positive()
        .default(10),
    PING_INTERVAL_SECONDS: z.coerce.number().positive().default(25),
    PORT: z.coerce.number().int().min(0).default(3638),
    REMATCH_SECONDS: z.coerce.number().positive().default(90),
    ROUND_RESULTS_SECONDS: z.coerce.number().min(0).default(8),
    SWEEP_INTERVAL_SECONDS: z.coerce.number().positive().default(60),
    TRUST_PROXY: booleanString,
});

const loadConfig = (env: NodeJS.ProcessEnv): ServerConfig => {
    const parsed = envSchema.parse(env);

    return {
        allowedOrigins: parsed.ALLOWED_ORIGINS.split(",")
            .map((origin) => origin.trim())
            .filter((origin) => !isEmpty(origin)),
        commandsPerSecond: parsed.COMMANDS_PER_SECOND,
        createLimit: parsed.CREATE_LIMIT_PER_HOUR,
        createWindowMs: 60 * MINUTE_MS,
        finishedTtlMs: parsed.FINISHED_TTL_MINUTES * MINUTE_MS,
        host: parsed.HOST,
        idleTtlMs: parsed.IDLE_TTL_MINUTES * MINUTE_MS,
        lobbyTtlMs: parsed.LOBBY_TTL_MINUTES * MINUTE_MS,
        maxBodyBytes: 4096,
        maxGameMs: parsed.MAX_GAME_MINUTES * MINUTE_MS,
        maxRooms: parsed.MAX_ROOMS,
        metricsHost: parsed.METRICS_HOST,
        metricsPort: parsed.METRICS_PORT,
        passwordAttemptLimit: parsed.PASSWORD_ATTEMPTS_PER_10_MINUTES,
        passwordWindowMs: 10 * MINUTE_MS,
        pingIntervalMs: parsed.PING_INTERVAL_SECONDS * SECOND_MS,
        port: parsed.PORT,
        rematchMs: parsed.REMATCH_SECONDS * SECOND_MS,
        roundResultsMs: parsed.ROUND_RESULTS_SECONDS * SECOND_MS,
        sweepIntervalMs: parsed.SWEEP_INTERVAL_SECONDS * SECOND_MS,
        trustProxy: parsed.TRUST_PROXY,
    };
};

export type { ServerConfig };
export { loadConfig };
