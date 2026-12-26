import type { RoomStatus, RoomView } from "@uno/protocol";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Analytics } from "./analytics";
import { buildRoom } from "./test-utils";
import { trackGames } from "./track-games";
import {
    receiveEvents,
    receiveRoomUpdate,
    receiveSnapshot,
    resetSession,
} from "./use-session";

const roomWith = (status: RoomStatus, changes: Partial<RoomView> = {}) => ({
    ...buildRoom(),
    status,
    ...changes,
});

describe("trackGames", () => {
    const track = vi.spyOn(Analytics, "track");
    let stop: () => void;

    beforeEach(() => {
        resetSession();
        track.mockReset();
        stop = trackGames();
    });

    afterEach(() => {
        stop();
    });

    it("reports a game starting once", () => {
        receiveSnapshot(roomWith("lobby"));
        receiveEvents([], roomWith("playing"));
        receiveEvents([], roomWith("playing"));

        expect(track.mock.calls).toEqual([
            [
                "Game Started",
                { botCount: 0, humanCount: 2, isHost: true, isRematch: false },
            ],
        ]);
    });

    it("counts bots separately and knows who isn't the host", () => {
        const seats = [
            ...buildRoom().seats,
            { bot: true, connected: true, id: "cy", name: "Cy" },
        ];

        receiveSnapshot(roomWith("lobby"));
        receiveEvents([], roomWith("playing", { seats, viewerId: "bob" }));

        expect(track).toHaveBeenCalledWith("Game Started", {
            botCount: 1,
            humanCount: 2,
            isHost: false,
            isRematch: false,
        });
    });

    it("reports a rematch", () => {
        receiveSnapshot(roomWith("finished"));
        receiveEvents([], roomWith("playing"));

        expect(track).toHaveBeenCalledWith(
            "Game Started",
            expect.objectContaining({ isRematch: true })
        );
    });

    it("reports why a game was closed", () => {
        receiveSnapshot(roomWith("playing"));
        receiveRoomUpdate(roomWith("finished", { closeReason: "idle" }));

        expect(track).toHaveBeenCalledWith(
            "Game Finished",
            expect.objectContaining({ closeReason: "idle" })
        );
    });

    it("reports a change that happened while disconnected", () => {
        receiveSnapshot(roomWith("lobby"));
        receiveSnapshot(roomWith("playing"));

        expect(track).toHaveBeenCalledTimes(1);
    });

    it("ignores a refresh in the middle of a game", () => {
        receiveSnapshot(roomWith("playing"));
        resetSession();
        receiveSnapshot(roomWith("playing"));

        expect(track).not.toHaveBeenCalled();
    });
});
