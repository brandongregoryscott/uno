import { describe, expect, it } from "vitest";
import { hideGameCodes } from "./hide-game-codes";

describe("hideGameCodes", () => {
    it("hides codes in urls and paths", () => {
        const properties = {
            $current_url: "https://uno.example.com/g/abcdefgh2345?a=1#b",
            $pathname: "/g/abcdefgh2345",
        };

        expect(hideGameCodes(properties)).toEqual({
            $current_url: "https://uno.example.com/g/:code?a=1#b",
            $pathname: "/g/:code",
        });
    });

    it("hides codes in nested values", () => {
        const properties = {
            $set_once: { $initial_pathname: "/g/abcdefgh2345" },
            urls: ["/g/abcdefgh2345"],
        };

        expect(hideGameCodes(properties)).toEqual({
            $set_once: { $initial_pathname: "/g/:code" },
            urls: ["/g/:code"],
        });
    });

    it("leaves everything else alone", () => {
        const timestamp = new Date();
        const properties = { $pathname: "/", humanCount: 2, timestamp };

        expect(hideGameCodes(properties)).toEqual(properties);
    });
});
