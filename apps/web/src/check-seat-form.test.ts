import { describe, expect, it } from "vitest";
import { checkSeatForm } from "./check-seat-form";

describe("checkSeatForm", () => {
    it("needs a name that isn't blank", () => {
        expect(
            checkSeatForm({ name: "  ", secret: "", secretRequired: false })
        ).toMatchObject({ field: "name" });
    });

    it("only needs a secret when the game has one", () => {
        const values = { name: "Alice", secret: "" };

        expect(
            checkSeatForm({ ...values, secretRequired: false })
        ).toBeUndefined();
        expect(
            checkSeatForm({ ...values, secretRequired: true })
        ).toMatchObject({ field: "secret" });
    });

    it("rejects a secret that's too short", () => {
        const values = { name: "Alice", secretRequired: false };

        expect(checkSeatForm({ ...values, secret: "abc" })).toMatchObject({
            field: "secret",
        });
        expect(checkSeatForm({ ...values, secret: "abcd" })).toBeUndefined();
    });
});
