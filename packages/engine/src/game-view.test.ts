import { first } from "lodash-es";
import { describe, expect, it } from "vitest";
import { createGame } from "./create-game";
import { projectEvent, projectView } from "./game-view";
import { buildState, cards } from "./test-utils";

const PLAYERS = [
    { id: "alice", name: "Alice" },
    { id: "bob", name: "Bob" },
];

describe("game-view", () => {
    describe("projectView", () => {
        it("shows only the viewer's own hand and hides the deck", () => {
            const { state } = createGame({ targetScore: 200 }, PLAYERS, 1);

            const result = projectView(state, "bob");
            const json = JSON.stringify(result);

            expect(result.hand).toEqual(state.players[1]?.hand);
            expect(result.deckSize).toBe(state.deck.length);

            for (const hidden of [
                ...(first(state.players)?.hand ?? []),
                ...state.deck,
            ]) {
                expect(json).not.toContain(`"${hidden.id}"`);
            }
        });

        it("doesn't show the random state", () => {
            const { state } = createGame({ targetScore: 200 }, PLAYERS, 1);

            expect(projectView(state, "bob")).not.toHaveProperty("rngState");
        });

        it("shows the drawn card only to the player who drew it", () => {
            const state = buildState({
                drawnCardId: "R1a",
                players: [
                    { hand: "R1a B2a", id: "alice" },
                    { hand: "Y1a", id: "bob" },
                ],
                turnStage: "drawn",
            });

            expect(projectView(state, "alice").drawnCardId).toBe("R1a");
            expect(projectView(state, "bob").drawnCardId).toBeUndefined();
        });
    });

    describe("projectEvent", () => {
        it("hides other players' hands when a round starts", () => {
            const result = projectEvent(
                {
                    dealerId: "bob",
                    discardTop: { color: "red", id: "R5a", value: "5" },
                    hands: { alice: cards("R1a R2a"), bob: cards("B1a B2a") },
                    round: 1,
                    type: "roundStarted",
                },
                "alice"
            );

            expect(result).toMatchObject({
                hand: cards("R1a R2a"),
                handSizes: { alice: 2, bob: 2 },
            });
            expect(result).not.toHaveProperty("hands");
        });

        it("shows drawn cards only to the player who drew them", () => {
            const event = {
                cards: cards("R1a R2a"),
                count: 2,
                playerId: "alice",
                reason: "drawTwo" as const,
                type: "cardsDrawn" as const,
            };

            expect(projectEvent(event, "alice")).toEqual(event);
            expect(projectEvent(event, "bob")).toEqual({
                count: 2,
                playerId: "alice",
                reason: "drawTwo",
                type: "cardsDrawn",
            });
        });
    });
});
