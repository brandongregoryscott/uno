import type {
    ApiErrorCode,
    ClientGameAction,
    CreateGameRequest,
    GameSummaryResponse,
    JoinGameRequest,
    RoomCloseReason,
    RoomSettings,
    SeatResponse,
    ServerErrorCode,
} from "@uno/protocol";
import { applyAction, MAX_PLAYERS, MIN_PLAYERS } from "@uno/engine";
import { DEFAULT_ROOM_SETTINGS } from "@uno/protocol";
import { isEmpty } from "lodash-es";
import type { ServerConfig } from "../config/server-config";
import type { GameStore, Room, Seat } from "./game-store";
import type { Result } from "./result";
import type { RoomNotifier } from "./room-publisher";
import { GameRunner } from "./game-runner";
import { RateLimiter } from "./rate-limiter";
import { err, ok } from "./result";
import { RoomPublisher } from "./room-publisher";
import { Secrets } from "./secrets";

type RoomServiceConfig = Pick<
    ServerConfig,
    | "createLimit"
    | "createWindowMs"
    | "finishedTtlMs"
    | "idleTtlMs"
    | "lobbyTtlMs"
    | "maxGameMs"
    | "maxRooms"
    | "passwordAttemptLimit"
    | "passwordWindowMs"
    | "rematchMs"
    | "roundResultsMs"
>;

type CommandResult = Result<undefined, ServerErrorCode>;

const BOT_NAMES = [
    "Bartholomew",
    "Cy",
    "Evangeline",
    "Fu",
    "Maximiliana",
    "Jo",
    "Guinevere",
];

class RoomService {
    readonly #config: RoomServiceConfig;

    readonly #createLimiter: RateLimiter;

    readonly #games: GameRunner;

    readonly #joinLimiter: RateLimiter;

    readonly #publisher: RoomPublisher;

    readonly #store: GameStore;

    constructor(
        config: RoomServiceConfig,
        store: GameStore,
        notifier: RoomNotifier
    ) {
        this.#config = config;
        this.#store = store;
        this.#publisher = new RoomPublisher(store, notifier);
        this.#games = new GameRunner(config, store, this.#publisher);
        this.#createLimiter = new RateLimiter(
            config.createLimit,
            config.createWindowMs
        );
        this.#joinLimiter = new RateLimiter(
            config.passwordAttemptLimit,
            config.passwordWindowMs
        );
    }

    act(
        code: string,
        playerId: string,
        action: ClientGameAction
    ): CommandResult {
        const room = this.#store.get(code);

        if (room?.status !== "playing" || room.game === undefined) {
            return err("wrongStatus");
        }

        const result = applyAction(room.game, playerId, action);

        if (!result.ok) {
            return err(result.error);
        }

        room.lastActivityAt = Date.now();
        this.#games.commit(room, result);

        return ok(undefined);
    }

    addBots(code: string, hostId: string, count: number): CommandResult {
        const lobby = this.#hostedLobby(code, hostId);

        if (!lobby.ok) {
            return lobby;
        }

        const room = lobby.value;
        const names = availableBotNames(room.seats).slice(
            0,
            Math.min(count, MAX_PLAYERS - room.seats.length)
        );

        if (isEmpty(names)) {
            return err("tableFull");
        }

        for (const name of names) {
            room.seats.push({
                bot: true,
                id: Secrets.generatePlayerId(),
                name,
                tokenHash: Secrets.hashToken(Secrets.generateToken()),
            });
        }

        room.lastActivityAt = Date.now();
        this.#publisher.publish(room);

        return ok(undefined);
    }

    authenticate(code: string, token: string): string | undefined {
        const tokenHash = Secrets.hashToken(token);

        return this.#store
            .get(code)
            ?.seats.find((seat) => seat.tokenHash === tokenHash)?.id;
    }

    async create(
        request: CreateGameRequest,
        ip: string
    ): Promise<Result<SeatResponse, ApiErrorCode>> {
        if (this.#store.count() >= this.#config.maxRooms) {
            return err("serverFull");
        }

        if (!this.#createLimiter.consume(ip)) {
            return err("rateLimited");
        }

        const passwordHash =
            request.password === undefined
                ? null
                : await Secrets.hashPassword(request.password);

        if (this.#store.count() >= this.#config.maxRooms) {
            return err("serverFull");
        }

        const code = this.#uniqueCode();
        const token = Secrets.generateToken();
        const now = Date.now();
        const seat = {
            id: Secrets.generatePlayerId(),
            name: request.name,
            tokenHash: Secrets.hashToken(token),
        };

        this.#store.save({
            code,
            createdAt: now,
            hostId: seat.id,
            lastActivityAt: now,
            passwordHash,
            seats: [seat],
            seq: 0,
            settings: { ...DEFAULT_ROOM_SETTINGS, ...request.settings },
            status: "lobby",
        });

        return ok({ code, playerId: seat.id, token });
    }

    dispose() {
        this.#games.dispose();
    }

    async join(
        code: string,
        request: JoinGameRequest,
        ip: string
    ): Promise<Result<SeatResponse, ApiErrorCode>> {
        const limiterKey = `${ip}:${code}`;
        const room = this.#store.get(code);

        if (room === undefined) {
            return err("gameNotFound");
        }

        if (room.status !== "lobby") {
            return err("gameInProgress");
        }

        if (this.#joinLimiter.isLimited(limiterKey)) {
            return err("rateLimited");
        }

        if (room.passwordHash === null) {
            this.#joinLimiter.consume(limiterKey);
        } else if (
            request.password === undefined ||
            !(await Secrets.verifyPassword(request.password, room.passwordHash))
        ) {
            this.#joinLimiter.consume(limiterKey);

            return err("wrongPassword");
        }

        const current = this.#store.get(code);

        if (current === undefined) {
            return err("gameNotFound");
        }

        if (current.status !== "lobby") {
            return err("gameInProgress");
        }

        if (current.seats.length >= MAX_PLAYERS) {
            return err("gameFull");
        }

        const normalizedName = request.name.toLowerCase();

        if (
            current.seats.some(
                (seat) => seat.name.toLowerCase() === normalizedName
            )
        ) {
            return err("nameTaken");
        }

        const token = Secrets.generateToken();
        const seat = {
            id: Secrets.generatePlayerId(),
            name: request.name,
            tokenHash: Secrets.hashToken(token),
        };

        current.seats.push(seat);
        current.lastActivityAt = Date.now();
        this.#publisher.publish(current);

        return ok({ code, playerId: seat.id, token });
    }

    kick(code: string, hostId: string, playerId: string): CommandResult {
        const lobby = this.#hostedLobby(code, hostId);

        if (!lobby.ok) {
            return lobby;
        }

        const room = lobby.value;

        if (playerId === hostId) {
            return err("cannotKickSelf");
        }

        if (!room.seats.some((seat) => seat.id === playerId)) {
            return err("playerNotFound");
        }

        room.seats = room.seats.filter((seat) => seat.id !== playerId);
        this.#publisher.publish(room);
        this.#publisher.seatRemoved(code, playerId, "kicked");

        return ok(undefined);
    }

    leave(code: string, playerId: string): CommandResult {
        const room = this.#store.get(code);

        if (room === undefined) {
            return ok(undefined);
        }

        if (room.status === "playing") {
            return err("wrongStatus");
        }

        room.seats = room.seats.filter((seat) => seat.id !== playerId);
        this.#publisher.seatRemoved(code, playerId, "left");

        const nextHost = room.seats.find((seat) => seat.bot !== true);

        if (nextHost === undefined) {
            this.#delete(code);

            return ok(undefined);
        }

        if (room.hostId === playerId) {
            room.hostId = nextHost.id;
        }

        if (room.rematchIds === undefined) {
            this.#publisher.publish(room);
        } else {
            room.rematchIds = room.rematchIds.filter((id) => id !== playerId);
            this.#games.updateRematch(room);
        }

        return ok(undefined);
    }

    rematch(code: string, playerId: string): CommandResult {
        const room = this.#store.get(code);

        if (room?.status !== "finished" || room.rematchIds === undefined) {
            return err("wrongStatus");
        }

        if (!room.rematchIds.includes(playerId)) {
            room.rematchIds.push(playerId);
        }

        room.lastActivityAt = Date.now();
        this.#games.updateRematch(room);

        return ok(undefined);
    }

    room(code: string): Room | undefined {
        return this.#store.get(code);
    }

    startGame(code: string, hostId: string): CommandResult {
        const lobby = this.#hostedLobby(code, hostId);

        if (!lobby.ok) {
            return lobby;
        }

        const room = lobby.value;

        if (room.seats.length < MIN_PLAYERS) {
            return err("notEnoughPlayers");
        }

        this.#games.start(room);

        return ok(undefined);
    }

    summary(code: string): GameSummaryResponse | undefined {
        const room = this.#store.get(code);

        if (room === undefined) {
            return undefined;
        }

        return {
            maxPlayers: MAX_PLAYERS,
            passwordRequired: room.passwordHash !== null,
            playerCount: room.seats.length,
            status: room.status,
        };
    }

    sweep(now = Date.now()) {
        for (const room of this.#store.list()) {
            if (
                room.status === "lobby" &&
                now - room.createdAt >= this.#config.lobbyTtlMs
            ) {
                this.#delete(room.code);
            } else if (
                room.status === "playing" &&
                now - (room.startedAt ?? room.createdAt) >=
                    this.#config.maxGameMs
            ) {
                this.#close(room, "gameTooLong", now);
            } else if (
                room.status === "playing" &&
                now - room.lastActivityAt >= this.#config.idleTtlMs
            ) {
                this.#close(room, "idle", now);
            } else if (
                room.status === "finished" &&
                now - (room.finishedAt ?? now) >= this.#config.finishedTtlMs
            ) {
                this.#delete(room.code);
            }
        }

        this.#createLimiter.prune(now);
        this.#joinLimiter.prune(now);
    }

    updateSettings(
        code: string,
        hostId: string,
        settings: RoomSettings
    ): CommandResult {
        const lobby = this.#hostedLobby(code, hostId);

        if (!lobby.ok) {
            return lobby;
        }

        const room = lobby.value;

        room.settings = settings;
        this.#publisher.publish(room);

        return ok(undefined);
    }

    #close(room: Room, reason: RoomCloseReason, now: number) {
        this.#games.clear(room.code);
        room.status = "finished";
        room.closeReason = reason;
        room.finishedAt = now;
        room.turnDeadline = undefined;
        room.nextRoundAt = undefined;
        this.#publisher.publish(room);
    }

    #delete(code: string) {
        this.#games.clear(code);
        this.#publisher.delete(code);
    }

    #hostedLobby(code: string, hostId: string): Result<Room, ServerErrorCode> {
        const room = this.#store.get(code);

        if (room?.status !== "lobby") {
            return err("wrongStatus");
        }

        if (room.hostId !== hostId) {
            return err("notHost");
        }

        return ok(room);
    }

    #uniqueCode(): string {
        let code = Secrets.generateGameCode();

        while (this.#store.get(code) !== undefined) {
            code = Secrets.generateGameCode();
        }

        return code;
    }
}

const availableBotNames = (seats: readonly Seat[]): string[] => {
    const taken = new Set(seats.map((seat) => seat.name.toLowerCase()));

    return BOT_NAMES.filter((name) => !taken.has(name.toLowerCase()));
};

export type { CommandResult, RoomServiceConfig };
export { RoomService };
