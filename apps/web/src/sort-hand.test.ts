import { describe, expect, it } from "vitest";
import { sortHand } from "./sort-hand";
import { cards } from "./test-utils";

describe("sortHand", () => {
    it("groups colors, then values, with wilds last", () => {
        const hand = cards("WFa", "B2a", "RSa", "WWa", "R9a", "B1a", "Y0a");

        expect(sortHand(hand).map((card) => card.id)).toEqual([
            "R9a",
            "RSa",
            "Y0a",
            "B1a",
            "B2a",
            "WWa",
            "WFa",
        ]);
    });
});
