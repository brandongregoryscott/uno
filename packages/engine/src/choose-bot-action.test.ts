import { describe, expect, it } from "vitest";
import type { GameState } from "./game-state";
import { chooseBotAction } from "./choose-bot-action";
import { projectView } from "./game-view";
import { buildState } from "./test-utils";

const FULL_HAND = "Y1a Y2a Y3a Y4a";

const withBotHand = (hand: string, rest: Partial<GameState> = {}) =>
    projectView(
        {
            ...buildState({
                players: [
                    { hand, id: "bot" },
                    { hand: FULL_HAND, id: "bob" },
                ],
            }),
            ...rest,
        },
        "bot"
    );

describe("chooseBotAction", () => {
    it("waits when it isn't the bot's turn", () => {
        const view = withBotHand("R1a R2a R3a", { currentPlayerIndex: 1 });

        expect(chooseBotAction(view)).toBeUndefined();
    });

    it("draws when nothing matches", () => {
        expect(chooseBotAction(withBotHand("B1a G2a Y3a"))).toEqual({
            type: "draw",
        });
    });

    it("plays its most valuable match and saves wilds", () => {
        const result = chooseBotAction(withBotHand("R2a R9a WWa B1a"));

        expect(result).toEqual({ cardId: "R9a", type: "play" });
    });

    it("picks the color it has most of for a wild", () => {
        const result = chooseBotAction(withBotHand("WWa B1a B2a G1a"));

        expect(result).toEqual({ cardId: "WWa", color: "blue", type: "play" });
    });

    it("blocks a player who is nearly out", () => {
        const state = buildState({
            players: [
                { hand: "R9a RSa B1a", id: "bot" },
                { hand: "Y1a", id: "bob" },
                { hand: FULL_HAND, id: "cara" },
            ],
        });

        expect(chooseBotAction(projectView(state, "bot"))).toEqual({
            cardId: "RSa",
            type: "play",
        });
    });

    it("looks the other way for the next player once play is reversed", () => {
        const state = buildState({
            direction: -1,
            players: [
                { hand: "R9a R1a RDa", id: "bot" },
                { hand: FULL_HAND, id: "bob" },
                { hand: "Y1a", id: "cara" },
            ],
        });

        expect(chooseBotAction(projectView(state, "bot"))).toMatchObject({
            cardId: "RDa",
        });
    });

    it("calls Uno before playing its second-last card", () => {
        const view = withBotHand("R1a B2a");

        expect(chooseBotAction(view)).toEqual({ type: "callUno" });
        expect(chooseBotAction({ ...view, unoCallerId: "bot" })).toEqual({
            cardId: "R1a",
            type: "play",
        });
    });

    it("can forget to call Uno", () => {
        const result = chooseBotAction(withBotHand("R1a B2a"), {
            forgetsUno: true,
        });

        expect(result).toEqual({ cardId: "R1a", type: "play" });
    });

    it("catches others out of turn, but not itself", () => {
        const caught = withBotHand("R1a R2a R3a", {
            currentPlayerIndex: 1,
            unoTargetId: "bob",
        });
        const own = withBotHand("B1a", {
            currentPlayerIndex: 1,
            unoTargetId: "bot",
        });

        expect(chooseBotAction(caught)).toEqual({
            playerId: "bob",
            type: "catchUno",
        });
        expect(chooseBotAction(own)).toBeUndefined();
    });
});
