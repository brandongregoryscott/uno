import type { ClientGameAction, RoomView } from "@uno/protocol";
import { canCallUnoEarly } from "@uno/engine";

type UnoMove = Extract<ClientGameAction, { type: "callUno" | "catchUno" }>;

// Whether the viewer can call Uno or catch someone. It's a race, so it needs the
// latest room rather than the one still being animated.
const getUnoMove = (room: RoomView | undefined): undefined | UnoMove => {
    const game = room?.game;

    if (room?.status !== "playing" || game?.phase !== "playing") {
        return undefined;
    }

    const { currentPlayerId, unoCallerId, unoTargetId, viewerId } = game;

    if (unoTargetId !== undefined) {
        return unoTargetId === viewerId
            ? { type: "callUno" }
            : { playerId: unoTargetId, type: "catchUno" };
    }

    return currentPlayerId === viewerId &&
        unoCallerId !== viewerId &&
        canCallUnoEarly(game)
        ? { type: "callUno" }
        : undefined;
};

export type { UnoMove };
export { getUnoMove };
