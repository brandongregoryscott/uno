import type { RoomCloseReason } from "@uno/protocol";

const CLOSE_REASON_MESSAGES: Record<RoomCloseReason, string> = {
    gameTooLong: "The game hit its time limit.",
    idle: "The game was closed after no one played for a while.",
    lobbyExpired: "The lobby expired before the game started.",
};

export { CLOSE_REASON_MESSAGES };
