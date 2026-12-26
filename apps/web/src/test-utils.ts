import type { Card, GameView } from "@uno/engine";
import type { RoomView } from "@uno/protocol";
import { createDeck, createGame, projectView } from "@uno/engine";
import { first } from "lodash-es";

const PLAYERS = [
    { id: "alice", name: "Alice" },
    { id: "bob", name: "Bob" },
];

const buildRoom = (viewerId = "alice", seq = 1): RoomView => {
    const { state } = createGame({ targetScore: 200 }, PLAYERS, 1);

    return {
        code: "abcdefgh",
        game: projectView(state, viewerId),
        hostId: "alice",
        passwordRequired: true,
        rematchIds: [],
        seats: PLAYERS.map((player) => ({
            ...player,
            bot: false,
            connected: true,
        })),
        seq,
        serverTime: Date.now(),
        settings: { targetScore: 200, turnTimerSeconds: 60 },
        status: "playing",
        viewerId,
    };
};

const cards = (...ids: string[]): Card[] =>
    ids.map((id) => {
        const card = createDeck().find((candidate) => candidate.id === id);

        if (card === undefined) {
            throw new Error(`Unknown card ${id}`);
        }

        return card;
    });

// Alice to play on a red 5
const buildTurn = (hand: Card[], changes: Partial<GameView> = {}): RoomView => {
    const room = buildRoom();
    const { state } = createGame({ targetScore: 200 }, PLAYERS, 1);

    return {
        ...room,
        game: {
            ...projectView(state, "alice"),
            currentColor: "red",
            currentPlayerId: "alice",
            discardTop: first(cards("R5a")),
            hand,
            turnStage: "play",
            ...changes,
        },
    };
};

export { buildRoom, buildTurn, cards };
