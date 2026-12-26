import { countBy, sumBy, uniqBy } from "lodash-es";
import { describe, expect, it } from "vitest";
import { cardPoints, createDeck } from "./card";
import { card } from "./test-utils";

describe("card", () => {
    describe("createDeck", () => {
        it("has 108 cards with unique ids", () => {
            const deck = createDeck();

            expect(deck).toHaveLength(108);
            expect(uniqBy(deck, "id")).toHaveLength(108);
        });

        it("has the right number of each card", () => {
            const counts = countBy(createDeck(), "value");

            expect(counts).toMatchObject({
                "0": 4,
                "7": 8,
                drawTwo: 8,
                reverse: 8,
                skip: 8,
                wild: 4,
                wildDrawFour: 4,
            });
        });

        it("adds up to 1240 points", () => {
            expect(sumBy(createDeck(), cardPoints)).toBe(1240);
        });
    });

    it.each([
        ["R0a", 0],
        ["B9b", 9],
        ["GSa", 20],
        ["YRa", 20],
        ["RDb", 20],
        ["WWa", 50],
        ["WFd", 50],
    ])("scores %s as %i", (id, points) => {
        expect(cardPoints(card(id))).toBe(points);
    });
});
