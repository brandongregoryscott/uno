import type { RoomStatus } from "./room-view";

type GameSummaryResponse = {
    maxPlayers: number;
    passwordRequired: boolean;
    playerCount: number;
    status: RoomStatus;
};

export type { GameSummaryResponse };
