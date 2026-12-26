import { isEmpty, last } from "lodash-es";
import type { Card } from "./card";
import type { GameState, PlayerState } from "./game-state";
import { createDeck } from "./card";

type TestStateOptions = {
    deck?: string;
    discard?: string;
    players: TestPlayer[];
} & Partial<Omit<GameState, "deck" | "discard" | "players">>;

type TestPlayer = {
    hand: string;
    id: string;
    score?: number;
};

const ALL_CARDS = new Map(createDeck().map((card) => [card.id, card]));

const cards = (ids: string): Card[] =>
    ids
        .split(" ")
        .filter((id) => !isEmpty(id))
        .map((id) => card(id));

const card = (id: string): Card => {
    const found = ALL_CARDS.get(id);

    if (found === undefined) {
        throw new Error(`Invalid card id ${id}`);
    }

    return { ...found };
};

const buildState = (parameter: TestStateOptions): GameState => {
    const { deck = "", discard = "R5a", players, ...rest } = parameter;

    const pile = cards(discard);

    return {
        currentColor: last(pile)?.color,
        currentPlayerIndex: 0,
        dealerIndex: players.length - 1,
        deck: cards(deck),
        direction: 1,
        discard: pile,
        phase: "playing",
        players: players.map((player): PlayerState => ({
            hand: cards(player.hand),
            id: player.id,
            name: player.id,
            score: player.score ?? 0,
        })),
        rngState: 1,
        round: 1,
        settings: { targetScore: 200 },
        turn: 1,
        turnStage: "play",
        ...rest,
    };
};

export { buildState, card, cards };
