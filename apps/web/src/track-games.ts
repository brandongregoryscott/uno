import type { RoomView } from "@uno/protocol";
import { Analytics } from "./analytics";
import { useSession } from "./use-session";

/** Reports games starting and finishing while this player is at the table. */
const trackGames = () =>
    useSession.subscribe(({ room }, { room: previous }) => {
        // The first room after a page load isn't a change, so refreshing
        // doesn't report a game twice
        if (
            room === undefined ||
            previous === undefined ||
            room.status === previous.status
        ) {
            return;
        }

        if (room.status === "playing") {
            Analytics.track("Game Started", {
                ...gameProperties(room),
                isRematch: previous.status === "finished",
            });
        } else if (room.status === "finished") {
            Analytics.track("Game Finished", {
                ...gameProperties(room),
                closeReason: room.closeReason,
            });
        }
    });

const gameProperties = (room: RoomView) => {
    const botCount = room.seats.filter((seat) => seat.bot).length;

    return {
        botCount,
        humanCount: room.seats.length - botCount,
        isHost: room.viewerId === room.hostId,
    };
};

export { trackGames };
