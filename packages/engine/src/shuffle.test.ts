import { range, sortBy } from "lodash-es";
import { describe, expect, it } from "vitest";
import { shuffle } from "./shuffle";

describe("shuffle", () => {
    it("is deterministic for a given seed", () => {
        const items = range(20);

        const first = shuffle(items, 42);
        const second = shuffle(items, 42);

        expect(first).toEqual(second);
    });

    it("keeps every item", () => {
        const items = range(20);

        const result = shuffle(items, 7);

        expect(sortBy(result.items)).toEqual(items);
    });

    it("produces different orders for different seeds", () => {
        const items = range(20);

        const first = shuffle(items, 1);
        const second = shuffle(items, 2);

        expect(first.items).not.toEqual(second.items);
    });
});
