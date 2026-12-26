import type { RemovedReason } from "@uno/protocol";

const REMOVED_MESSAGES: Record<RemovedReason, string> = {
    closed: "This game has ended.",
    kicked: "The host removed you from this game.",
    left: "You left the game.",
    rematchMissed: "The next game started without you.",
};

export { REMOVED_MESSAGES };
