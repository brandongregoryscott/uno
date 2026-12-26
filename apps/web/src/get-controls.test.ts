import { describe, expect, it } from "vitest";
import { getControls } from "./get-controls";
import { buildTurn, cards } from "./test-utils";

const IDLE = { animating: false, awaitingServer: false };

describe("getControls", () => {
    it("lets the current player play a match or draw", () => {
        const room = buildTurn(cards("R9a", "B5a", "B1a"));

        expect(getControls(room, IDLE)).toEqual({
            canDraw: true,
            canPass: false,
            canPlay: true,
            isMyTurn: true,
            playableIds: ["R9a", "B5a"],
        });
    });

    it("only leaves drawing when nothing matches", () => {
        const result = getControls(buildTurn(cards("B1a", "G2a")), IDLE);

        expect(result).toMatchObject({ canDraw: true, canPlay: false });
    });

    it("locks input for other players", () => {
        const room = buildTurn(cards("R9a"), { currentPlayerId: "bob" });

        expect(getControls(room, IDLE)).toEqual({
            canDraw: false,
            canPass: false,
            canPlay: false,
            isMyTurn: false,
            playableIds: [],
        });
    });

    it.each(["animating", "awaitingServer"])("locks input while %s", (flag) => {
        const result = getControls(buildTurn(cards("R9a")), {
            ...IDLE,
            [flag]: true,
        });

        expect(result.canDraw).toBe(false);
        expect(result.canPlay).toBe(false);
    });

    it("only lets the drawn card be played or kept", () => {
        const room = buildTurn(cards("R9a", "R1a"), {
            drawnCardId: "R1a",
            turnStage: "drawn",
        });

        expect(getControls(room, IDLE)).toMatchObject({
            canDraw: false,
            canPass: true,
            playableIds: ["R1a"],
        });
    });
});
