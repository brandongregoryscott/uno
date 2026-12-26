import { describe, expect, it } from "vitest";
import { getUnoMove } from "./get-uno-move";
import { buildTurn, cards } from "./test-utils";

const TWO_CARDS = cards("R9a", "B1a");

describe("getUnoMove", () => {
    it("offers the call before playing the second-last card", () => {
        expect(getUnoMove(buildTurn(TWO_CARDS))).toEqual({ type: "callUno" });
    });

    it.each([
        ["it's already called", TWO_CARDS, { unoCallerId: "alice" }],
        ["it's someone else's turn", TWO_CARDS, { currentPlayerId: "bob" }],
        ["there's nothing to play", cards("G9a", "B1a"), {}],
        ["there are more cards", cards("R9a", "R8a", "B1a"), {}],
        ["the round is over", TWO_CARDS, { phase: "roundOver" as const }],
    ])("doesn't offer it when %s", (_reason, hand, changes) => {
        expect(getUnoMove(buildTurn(hand, changes))).toBeUndefined();
    });

    it("offers a late call to a player who forgot", () => {
        const room = buildTurn(cards("B1a"), {
            currentPlayerId: "bob",
            unoTargetId: "alice",
        });

        expect(getUnoMove(room)).toEqual({ type: "callUno" });
    });

    it("offers to catch someone else, whoever's turn it is", () => {
        const room = buildTurn(cards("B1a", "B2a", "B3a"), {
            unoTargetId: "bob",
        });

        expect(getUnoMove(room)).toEqual({ playerId: "bob", type: "catchUno" });
    });
});
