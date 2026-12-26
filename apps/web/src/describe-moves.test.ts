import type { EventView } from "@uno/engine";
import { describe, expect, it } from "vitest";
import { describeMoves } from "./describe-moves";
import { buildRoom, cards } from "./test-utils";

const [RED_NINE, WILD] = cards("R9a", "WWa");

describe("describeMoves", () => {
    const room = buildRoom("alice");

    const describeOne = (event: EventView) => describeMoves([event], room);

    it("names the player and the card", () => {
        if (RED_NINE === undefined) {
            throw new Error("No card");
        }

        const event = { card: RED_NINE, type: "cardPlayed" } as const;

        expect(describeOne({ ...event, color: "red", playerId: "bob" })).toBe(
            "Bob plays Red 9."
        );
        expect(describeOne({ ...event, color: "red", playerId: "alice" })).toBe(
            "You play Red 9."
        );
    });

    it("says which color a wild was played for", () => {
        if (WILD === undefined) {
            throw new Error("No card");
        }

        expect(
            describeOne({
                card: WILD,
                color: "blue",
                playerId: "bob",
                type: "cardPlayed",
            })
        ).toBe("Bob plays Wild. It's blue now.");
    });

    it("doesn't reveal what others draw", () => {
        const event = { count: 1, reason: "turn", type: "cardsDrawn" } as const;

        expect(describeOne({ ...event, playerId: "bob" })).toBe(
            "Bob draws a card."
        );
        expect(
            describeOne({ ...event, cards: cards("R9a"), playerId: "alice" })
        ).toBe("You drew Red 9.");
        expect(
            describeOne({
                ...event,
                count: 4,
                playerId: "bob",
                reason: "wildDrawFour",
            })
        ).toBe("Bob draws 4 cards.");
    });

    it("keeps the catch rather than the cards it costs", () => {
        expect(
            describeMoves(
                [
                    { catcherId: "bob", playerId: "alice", type: "unoCaught" },
                    {
                        count: 2,
                        playerId: "alice",
                        reason: "caught",
                        type: "cardsDrawn",
                    },
                ],
                room
            )
        ).toBe("Bob catches you! That's 2 more cards.");
    });

    it("has nothing to say about an empty batch", () => {
        expect(describeMoves([], room)).toBeUndefined();
    });
});
