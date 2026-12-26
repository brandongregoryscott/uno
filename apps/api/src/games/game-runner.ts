import type { GameAction, GameState, Transition } from "@uno/engine";
import {
    applyAction,
    chooseBotAction,
    createGame,
    MIN_PLAYERS,
    projectView,
    startNextRound,
} from "@uno/engine";
import type { ServerConfig } from "../config/server-config";
import type { GameStore, Room } from "./game-store";
import type { RoomPublisher } from "./room-publisher";
import { Secrets } from "./secrets";

type GameRunnerConfig = Pick<ServerConfig, "rematchMs" | "roundResultsMs">;

type BotMove = {
    action: GameAction;
    playerId: string;
};

// Long enough for the cards to land before the next move
const BOT_THINK_MS = 1100;

// Dealing takes longer
const BOT_DEAL_MS = 4000;

// Gives people a chance to call Uno late, or to catch someone first
const BOT_CATCH_MS = 3000;

const BOT_FORGETS_UNO_CHANCE = 0.2;

// Moves started games along: turn timers, bot turns, new rounds and rematches.
class GameRunner {
    readonly #botTimers = new Map<string, NodeJS.Timeout>();

    readonly #config: GameRunnerConfig;

    readonly #publisher: RoomPublisher;

    readonly #store: GameStore;

    readonly #timers = new Map<string, NodeJS.Timeout>();

    constructor(
        config: GameRunnerConfig,
        store: GameStore,
        publisher: RoomPublisher
    ) {
        this.#config = config;
        this.#store = store;
        this.#publisher = publisher;
    }

    clear(code: string) {
        clearTimeout(this.#timers.get(code));
        this.#timers.delete(code);
        clearTimeout(this.#botTimers.get(code));
        this.#botTimers.delete(code);
    }

    commit(room: Room, transition: Transition) {
        const previous = room.game;
        const { state } = transition;
        const now = Date.now();

        room.game = state;
        room.nextRoundAt = undefined;

        if (state.phase === "gameOver") {
            room.status = "finished";
            room.finishedAt = now;
            room.turnDeadline = undefined;
            room.rematchAt = now + this.#config.rematchMs;
            room.rematchIds = room.seats
                .filter((seat) => seat.bot === true)
                .map((seat) => seat.id);

            this.#schedule(room.code, this.#config.rematchMs, () =>
                this.#expireRematch(room.code)
            );
        } else if (state.phase === "roundOver") {
            room.turnDeadline = undefined;
            room.nextRoundAt = now + this.#config.roundResultsMs;

            this.#schedule(room.code, this.#config.roundResultsMs, () =>
                this.#startNextRound(room.code)
            );
        } else if (room.settings.turnTimerSeconds === null) {
            this.clear(room.code);
            room.turnDeadline = undefined;
        } else if (
            previous === undefined ||
            !isSameTurn(previous, state) ||
            room.turnDeadline === undefined
        ) {
            const delayMs = room.settings.turnTimerSeconds * 1000;
            const deadline = now + delayMs;

            room.turnDeadline = deadline;

            this.#schedule(room.code, delayMs, () =>
                this.#timeOutTurn(room.code, deadline)
            );
        }

        this.#publisher.publish(room, transition.events);
        this.#scheduleBotMove(room, botDelayMs(transition));
    }

    dispose() {
        for (const timer of [
            ...this.#timers.values(),
            ...this.#botTimers.values(),
        ]) {
            clearTimeout(timer);
        }

        this.#timers.clear();
        this.#botTimers.clear();
    }

    start(room: Room) {
        const now = Date.now();
        const transition = createGame(
            { targetScore: room.settings.targetScore },
            room.seats.map((seat) => ({ id: seat.id, name: seat.name })),
            Secrets.generateSeed()
        );

        room.status = "playing";
        room.startedAt = now;
        room.lastActivityAt = now;
        this.commit(room, transition);
    }

    updateRematch(room: Room) {
        const rematchIds = room.rematchIds ?? [];

        if (
            canRematch(room) &&
            room.seats.every((seat) => rematchIds.includes(seat.id))
        ) {
            this.#startRematch(room);
        } else {
            this.#publisher.publish(room);
        }
    }

    #expireRematch(code: string) {
        const room = this.#store.get(code);

        if (room?.status !== "finished" || room.rematchIds === undefined) {
            return;
        }

        if (canRematch(room)) {
            this.#startRematch(room);

            return;
        }

        room.rematchAt = undefined;
        room.rematchIds = undefined;
        this.#publisher.publish(room);
    }

    #playBotMove(code: string) {
        const room = this.#store.get(code);
        const game = room?.game;

        if (room?.status !== "playing" || game === undefined) {
            return;
        }

        const move = chooseBotMove(room, game);

        if (move === undefined) {
            return;
        }

        // Bot moves don't count as activity, so a table left to bots still
        // closes when idle
        const result = applyAction(game, move.playerId, move.action);

        if (result.ok) {
            this.commit(room, result);
        }
    }

    #schedule(code: string, delayMs: number, callback: () => void) {
        this.clear(code);
        this.#timers.set(
            code,
            setTimeout(() => {
                this.#timers.delete(code);
                callback();
            }, delayMs)
        );
    }

    #scheduleBotMove(room: Room, delayMs: number) {
        const { game } = room;

        clearTimeout(this.#botTimers.get(room.code));
        this.#botTimers.delete(room.code);

        if (
            room.status !== "playing" ||
            game === undefined ||
            chooseBotMove(room, game) === undefined
        ) {
            return;
        }

        this.#botTimers.set(
            room.code,
            setTimeout(() => {
                this.#botTimers.delete(room.code);
                this.#playBotMove(room.code);
            }, delayMs)
        );
    }

    #startNextRound(code: string) {
        const room = this.#store.get(code);

        if (room?.status !== "playing" || room.game === undefined) {
            return;
        }

        const result = startNextRound(room.game);

        if (result.ok) {
            this.commit(room, result);
        }
    }

    #startRematch(room: Room) {
        const rematchIds = new Set(room.rematchIds);
        const missed = room.seats.filter((seat) => !rematchIds.has(seat.id));

        room.seats = room.seats.filter((seat) => rematchIds.has(seat.id));

        if (!rematchIds.has(room.hostId)) {
            room.hostId =
                room.seats.find((seat) => seat.bot !== true)?.id ?? room.hostId;
        }

        room.closeReason = undefined;
        room.finishedAt = undefined;
        room.rematchAt = undefined;
        room.rematchIds = undefined;

        for (const seat of missed) {
            this.#publisher.seatRemoved(room.code, seat.id, "rematchMissed");
        }

        this.start(room);
    }

    #timeOutTurn(code: string, deadline: number) {
        const room = this.#store.get(code);

        if (
            room?.status !== "playing" ||
            room.game === undefined ||
            room.turnDeadline !== deadline
        ) {
            return;
        }

        const playerId =
            room.game.players[room.game.currentPlayerIndex]?.id ?? "";
        const result = applyAction(room.game, playerId, { type: "timeout" });

        if (result.ok) {
            this.commit(room, result);
        }
    }
}

const botDelayMs = (transition: Transition): number => {
    const { events, state } = transition;

    if (events.some((event) => event.type === "roundStarted")) {
        return BOT_DEAL_MS;
    }

    return state.unoTargetId === undefined ? BOT_THINK_MS : BOT_CATCH_MS;
};

// The current player if it's a bot, or any bot with someone to catch.
const chooseBotMove = (room: Room, game: GameState): BotMove | undefined => {
    const forgetsUno = Math.random() < BOT_FORGETS_UNO_CHANCE;

    for (const { bot, id } of room.seats) {
        const action =
            bot === true
                ? chooseBotAction(projectView(game, id), { forgetsUno })
                : undefined;

        if (action !== undefined) {
            return { action, playerId: id };
        }
    }

    return undefined;
};

const canRematch = (room: Room): boolean => {
    const rematchIds = new Set(room.rematchIds);
    const players = room.seats.filter((seat) => rematchIds.has(seat.id));

    return (
        players.length >= MIN_PLAYERS &&
        players.some((seat) => seat.bot !== true)
    );
};

const isSameTurn = (previous: GameState, next: GameState): boolean =>
    previous.phase === "playing" &&
    previous.round === next.round &&
    previous.turn === next.turn;

export type { GameRunnerConfig };
export { GameRunner };
