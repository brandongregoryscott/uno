import type {
    GameSettings,
    GameState,
    PlayerConfig,
    Transition,
} from "./game-state";
import { startRound } from "./start-round";

const MIN_PLAYERS = 2;

const MAX_PLAYERS = 8;

const MIN_TARGET_SCORE = 100;

const MAX_TARGET_SCORE = 500;

const TARGET_SCORE_STEP = 100;

const createGame = (
    settings: GameSettings,
    players: readonly PlayerConfig[],
    seed: number
): Transition => {
    if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) {
        throw new RangeError(
            `A game needs between ${MIN_PLAYERS} and ${MAX_PLAYERS} players`
        );
    }

    if (
        settings.targetScore % TARGET_SCORE_STEP !== 0 ||
        settings.targetScore < MIN_TARGET_SCORE ||
        settings.targetScore > MAX_TARGET_SCORE
    ) {
        throw new RangeError(
            `The target score must be a multiple of ${TARGET_SCORE_STEP} between ${MIN_TARGET_SCORE} and ${MAX_TARGET_SCORE}`
        );
    }

    if (new Set(players.map((player) => player.id)).size !== players.length) {
        throw new Error("Player ids must be unique");
    }

    const state: GameState = {
        currentPlayerIndex: 0,
        dealerIndex: players.length - 1,
        deck: [],
        direction: 1,
        discard: [],
        phase: "playing",
        players: players.map((player) => ({
            hand: [],
            id: player.id,
            name: player.name,
            score: 0,
        })),
        rngState: seed | 0,
        round: 0,
        settings: { ...settings },
        turn: 0,
        turnStage: "play",
    };

    return { events: startRound(state), state };
};

export {
    createGame,
    MAX_PLAYERS,
    MAX_TARGET_SCORE,
    MIN_PLAYERS,
    MIN_TARGET_SCORE,
    TARGET_SCORE_STEP,
};
