import { last } from "lodash-es";
import type { Card, Color } from "./card";
import type {
    CardsDrawnEvent,
    Direction,
    GameEvent,
    GamePhase,
    GameSettings,
    GameState,
    RoundResult,
    RoundStartedEvent,
    TurnStage,
} from "./game-state";
import { playerAt } from "./current-player";

type PlayerView = {
    handSize: number;
    id: string;
    name: string;
    score: number;
};

type GameView = {
    currentColor?: Color;
    currentPlayerId: string;
    dealerId: string;
    deckSize: number;
    direction: Direction;
    discardTop?: Card;
    drawnCardId?: string;
    hand: Card[];
    lastRoundResult?: RoundResult;
    phase: GamePhase;
    players: PlayerView[];
    round: number;
    settings: GameSettings;
    turnStage: TurnStage;
    unoCallerId?: string;
    unoTargetId?: string;
    viewerId: string;
    winnerId?: string;
};

type HiddenRoundStartedEvent = {
    hand: Card[];
    handSizes: Record<string, number>;
} & Omit<RoundStartedEvent, "hands">;

type HiddenCardsDrawnEvent = {
    // Left out when someone else drew them
    cards?: Card[];
} & Omit<CardsDrawnEvent, "cards">;

type EventView =
    | Exclude<GameEvent, { type: "cardsDrawn" | "roundStarted" }>
    | HiddenCardsDrawnEvent
    | HiddenRoundStartedEvent;

const projectView = (state: GameState, viewerId: string): GameView => {
    const viewer = state.players.find((player) => player.id === viewerId);
    const currentPlayerId = playerAt(state, state.currentPlayerIndex).id;

    return {
        currentColor: state.currentColor,
        currentPlayerId,
        dealerId: playerAt(state, state.dealerIndex).id,
        deckSize: state.deck.length,
        direction: state.direction,
        discardTop: last(state.discard),
        drawnCardId:
            currentPlayerId === viewerId ? state.drawnCardId : undefined,
        hand: viewer === undefined ? [] : [...viewer.hand],
        lastRoundResult: state.lastRoundResult,
        phase: state.phase,
        players: state.players.map((player) => ({
            handSize: player.hand.length,
            id: player.id,
            name: player.name,
            score: player.score,
        })),
        round: state.round,
        settings: state.settings,
        turnStage: state.turnStage,
        unoCallerId: state.unoCallerId,
        unoTargetId: state.unoTargetId,
        viewerId,
        winnerId: state.winnerId,
    };
};

const projectEvent = (event: GameEvent, viewerId: string): EventView => {
    if (event.type === "roundStarted") {
        const { hands, ...rest } = event;

        return {
            ...rest,
            hand: hands[viewerId] ?? [],
            handSizes: Object.fromEntries(
                Object.entries(hands).map(([playerId, hand]) => [
                    playerId,
                    hand.length,
                ])
            ),
        };
    }

    if (event.type === "cardsDrawn" && event.playerId !== viewerId) {
        const { cards: _cards, ...rest } = event;

        return rest;
    }

    return event;
};

export type { EventView, GameView, PlayerView };
export { projectEvent, projectView };
