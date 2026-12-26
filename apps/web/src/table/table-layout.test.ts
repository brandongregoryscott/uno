import { range, sortBy } from "lodash-es";
import { describe, expect, it } from "vitest";
import type { Rect } from "./table-layout";
import {
    CARD_HEIGHT,
    CARD_WIDTH,
    computeLayout,
    deckStackWidth,
    slotPosition,
} from "./table-layout";

const SCREENS = [
    { density: 3, height: 700, name: "phone", width: 390 },
    { density: 3, height: 560, name: "small phone", width: 360 },
    { density: 3, height: 340, name: "phone on its side", width: 844 },
    { density: 2, height: 1180, name: "tablet", width: 820 },
    { density: 2, height: 760, name: "laptop", width: 1280 },
    { density: 1, height: 1300, name: "monitor", width: 2560 },
    { density: 1, height: 500, name: "small window", width: 700 },
];

const PLAYER_COUNTS = [2, 3, 4, 5, 6, 7, 8];

const CASES = SCREENS.flatMap((screen) =>
    PLAYER_COUNTS.map((count) => ({ ...screen, count }))
);

const players = (count: number) => range(count).map((index) => `p${index}`);

const overlap = (left: Rect, right: Rect) =>
    left.x < right.x + right.width &&
    right.x < left.x + left.width &&
    left.y < right.y + right.height &&
    right.y < left.y + left.height;

describe("computeLayout", () => {
    it.each([
        [0, 0],
        [1, 0],
        [2, 2],
        [3, 4],
        [4, 6],
        [5, 8],
        [44, 8],
    ])("stacks a deck of %i to stick out by %i", (deckSize, width) => {
        expect(deckStackWidth(deckSize)).toBe(width);
    });

    it.each(CASES)(
        "keeps windows on screen and apart: $name, $count players",
        ({ count, ...screen }) => {
            const layout = computeLayout(screen, players(count), "p0");
            const windows = [
                layout.table,
                ...[...layout.seats.values()].map((seat) => seat.window),
            ];

            expect(layout.width * layout.unit).toBeLessThanOrEqual(
                screen.width
            );
            expect(layout.height * layout.unit).toBeLessThanOrEqual(
                screen.height
            );

            windows.forEach((window, index) => {
                expect(window.x).toBeGreaterThanOrEqual(0);
                expect(window.y).toBeGreaterThanOrEqual(0);
                expect(window.x + window.width).toBeLessThanOrEqual(
                    layout.width
                );
                expect(window.y + window.height).toBeLessThanOrEqual(
                    layout.height
                );

                for (const other of windows.slice(index + 1)) {
                    expect(overlap(window, other)).toBe(false);
                }
            });
        }
    );

    it.each(CASES)(
        "fits the piles and hands of any size: $name, $count players",
        ({ count, ...screen }) => {
            const { deck, discard, seats, table } = computeLayout(
                screen,
                players(count),
                "p0"
            );

            expect(discard.x - deck.x).toBeGreaterThan(
                CARD_WIDTH + deckStackWidth(108)
            );
            expect(deck.y - CARD_HEIGHT / 2).toBeGreaterThan(table.y + 12);
            expect(deck.y + CARD_HEIGHT / 2).toBeLessThan(
                table.y + table.height
            );

            for (const seat of seats.values()) {
                if (!seat.showCards) {
                    continue;
                }

                const halfWidth = (seat.isViewer ? CARD_WIDTH : 11) / 2;
                const halfHeight = (seat.isViewer ? CARD_HEIGHT : 15) / 2;

                for (const handSize of [1, 2, 7, 12, 25, 60]) {
                    for (const index of range(handSize)) {
                        const { x, y } = slotPosition(seat, index, handSize);

                        expect(x - halfWidth).toBeGreaterThan(seat.window.x);
                        expect(x + halfWidth).toBeLessThan(
                            seat.window.x + seat.window.width
                        );
                        expect(y - halfHeight).toBeGreaterThan(
                            seat.window.y + 12
                        );
                        expect(y + halfHeight).toBeLessThan(
                            seat.window.y + seat.window.height
                        );
                    }
                }
            }
        }
    );

    it("keeps the numbers showing for hands of up to 20 cards", () => {
        for (const screen of SCREENS.slice(0, 5)) {
            const viewer = computeLayout(screen, players(4), "p0").seats.get(
                "p0"
            );

            if (viewer === undefined) {
                throw new Error("The viewer has no seat");
            }

            const first = slotPosition(viewer, 0, 20);
            const second = slotPosition(viewer, 1, 20);

            expect(second.x - first.x).toBeGreaterThanOrEqual(13);
        }
    });

    it("keeps clear of the safe area", () => {
        const insets = { bottom: 34, left: 0, right: 0, top: 47 };
        const layout = computeLayout(
            { density: 3, height: 844, insets, width: 390 },
            players(4),
            "p0"
        );

        expect(layout.origin.y).toBe(47);
        expect(
            layout.origin.y + layout.height * layout.unit
        ).toBeLessThanOrEqual(844 - 34);
    });

    it("seats opponents clockwise from the viewer", () => {
        const { seats } = computeLayout(
            { density: 1, height: 760, width: 1280 },
            players(4),
            "p2"
        );
        const order = sortBy(
            [...seats.entries()].filter(([, seat]) => !seat.isViewer),
            ([, seat]) => seat.window.x
        ).map(([playerId]) => playerId);

        expect(order).toEqual(["p3", "p0", "p1"]);
    });
});
