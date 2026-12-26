import type { GameEvent } from "@uno/engine";
import type {
    ClientMessage,
    RemovedReason,
    ServerMessage,
} from "@uno/protocol";
import type { ServerResponse } from "node:http";
import { projectEvent } from "@uno/engine";
import { isEmpty } from "lodash-es";
import type { ServerConfig } from "../config/server-config";
import type { Room } from "../games/game-store";
import type { RoomNotifier } from "../games/room-publisher";
import type { CommandResult, RoomService } from "../games/room-service";
import { buildRoomView } from "../games/build-room-view";
import { RateLimiter } from "../games/rate-limiter";
import { err, ok } from "../games/result";
import { logStreamOpen } from "../logger";

type ConnectionConfig = Pick<
    ServerConfig,
    "commandsPerSecond" | "pingIntervalMs"
>;

const COMMAND_WINDOW_MS = 1000;

const STREAM_HEADERS = {
    "Cache-Control": "no-cache",
    "Content-Type": "text/event-stream",
    "X-Accel-Buffering": "no",
};

class ConnectionManager implements RoomNotifier {
    readonly #commandLimiter: RateLimiter;

    readonly #config: ConnectionConfig;

    readonly #rooms = new Map<string, Map<string, Set<ServerResponse>>>();

    #pingTimer?: NodeJS.Timeout;

    #roomService?: RoomService;

    constructor(config: ConnectionConfig) {
        this.#config = config;
        this.#commandLimiter = new RateLimiter(
            config.commandsPerSecond,
            COMMAND_WINDOW_MS
        );
    }

    attach(roomService: RoomService) {
        this.#roomService = roomService;
        this.#pingTimer = setInterval(
            () => this.#pingAll(),
            this.#config.pingIntervalMs
        );
    }

    command(
        code: string,
        token: string,
        message: ClientMessage
    ): CommandResult {
        const playerId = this.#service().authenticate(code, token);

        if (playerId === undefined) {
            return err("invalidToken");
        }

        if (!this.#commandLimiter.consume(`${code}:${playerId}`)) {
            return err("rateLimited");
        }

        return this.#runCommand(code, playerId, message);
    }

    dispose() {
        clearInterval(this.#pingTimer);

        for (const response of this.#allStreams()) {
            response.end();
        }
    }

    openStream(
        code: string,
        token: string,
        response: ServerResponse
    ): CommandResult {
        const service = this.#service();
        const playerId = service.authenticate(code, token);
        const room = service.room(code);

        if (playerId === undefined || room === undefined) {
            return err("invalidToken");
        }

        response.writeHead(200, STREAM_HEADERS);
        logStreamOpen(response);

        response.on("close", () => this.#untrack(code, playerId, response));

        this.#track(code, playerId, response);
        send(response, {
            room: buildRoomView(room, playerId, this.#connectedIds(code)),
            type: "snapshot",
        });
        this.#notifyOthers(room, playerId);

        return ok(undefined);
    }

    roomChanged(room: Room, events: GameEvent[]) {
        const playerStreams = this.#rooms.get(room.code);

        if (playerStreams === undefined) {
            return;
        }

        const connectedIds = this.#connectedIds(room.code);

        for (const [playerId, streams] of playerStreams) {
            const roomView = buildRoomView(room, playerId, connectedIds);
            const message: ServerMessage = isEmpty(events)
                ? { room: roomView, type: "roomUpdated" }
                : {
                      events: events.map((event) =>
                          projectEvent(event, playerId)
                      ),
                      room: roomView,
                      type: "events",
                  };

            for (const response of streams) {
                send(response, message);
            }
        }
    }

    roomDeleted(code: string) {
        for (const streams of this.#rooms.get(code)?.values() ?? []) {
            for (const response of streams) {
                remove(response, "closed");
            }
        }

        this.#rooms.delete(code);
    }

    seatRemoved(code: string, playerId: string, reason: RemovedReason) {
        for (const response of this.#rooms.get(code)?.get(playerId) ?? []) {
            remove(response, reason);
        }
    }

    *#allStreams(): Iterable<ServerResponse> {
        for (const playerStreams of this.#rooms.values()) {
            for (const streams of playerStreams.values()) {
                yield* streams;
            }
        }
    }

    #connectedIds(code: string): Set<string> {
        const connected = new Set<string>();

        for (const [playerId, streams] of this.#rooms.get(code) ?? []) {
            if (streams.size > 0) {
                connected.add(playerId);
            }
        }

        return connected;
    }

    #notifyOthers(room: Room, changedPlayerId: string) {
        const connectedIds = this.#connectedIds(room.code);

        for (const [playerId, streams] of this.#rooms.get(room.code) ?? []) {
            if (playerId === changedPlayerId) {
                continue;
            }

            const roomView = buildRoomView(room, playerId, connectedIds);

            for (const response of streams) {
                send(response, { room: roomView, type: "roomUpdated" });
            }
        }
    }

    #pingAll() {
        for (const response of this.#allStreams()) {
            response.write(": ping\n\n");
        }

        this.#commandLimiter.prune();
    }

    #runCommand(
        code: string,
        playerId: string,
        message: ClientMessage
    ): CommandResult {
        const service = this.#service();

        switch (message.type) {
            case "action":
                return service.act(code, playerId, message.action);
            case "addBots":
                return service.addBots(code, playerId, message.count);
            case "kick":
                return service.kick(code, playerId, message.playerId);
            case "leave":
                return service.leave(code, playerId);
            case "rematch":
                return service.rematch(code, playerId);
            case "startGame":
                return service.startGame(code, playerId);
            case "updateSettings":
                return service.updateSettings(code, playerId, message.settings);
        }
    }

    #service(): RoomService {
        if (this.#roomService === undefined) {
            throw new Error("ConnectionManager is not attached");
        }

        return this.#roomService;
    }

    #track(code: string, playerId: string, response: ServerResponse) {
        const playerStreams =
            this.#rooms.get(code) ?? new Map<string, Set<ServerResponse>>();
        const streams =
            playerStreams.get(playerId) ?? new Set<ServerResponse>();

        streams.add(response);
        playerStreams.set(playerId, streams);
        this.#rooms.set(code, playerStreams);
    }

    #untrack(code: string, playerId: string, response: ServerResponse) {
        const playerStreams = this.#rooms.get(code);
        const streams = playerStreams?.get(playerId);

        streams?.delete(response);

        if (streams?.size === 0) {
            playerStreams?.delete(playerId);

            const room = this.#service().room(code);

            if (room !== undefined) {
                this.#notifyOthers(room, playerId);
            }
        }

        if (playerStreams?.size === 0) {
            this.#rooms.delete(code);
        }
    }
}

const send = (response: ServerResponse, message: ServerMessage) => {
    if (!response.writableEnded) {
        response.write(`data: ${JSON.stringify(message)}\n\n`);
    }
};

const remove = (response: ServerResponse, reason: RemovedReason) => {
    send(response, { reason, type: "removed" });
    response.end();
};

export type { ConnectionConfig };
export { ConnectionManager };
