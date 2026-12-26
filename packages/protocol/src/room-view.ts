import type { GameView } from "@uno/engine";
import type { RoomSettings } from "./room-settings";

type SeatView = {
    bot: boolean;
    connected: boolean;
    id: string;
    name: string;
};

type RoomCloseReason = "gameTooLong" | "idle" | "lobbyExpired";

type RoomStatus = "finished" | "lobby" | "playing";

type RoomView = {
    closeReason?: RoomCloseReason;
    code: string;
    game?: GameView;
    hostId: string;
    nextRoundAt?: number;
    passwordRequired: boolean;
    rematchAt?: number;
    rematchIds: string[];
    seats: SeatView[];
    seq: number;
    serverTime: number;
    settings: RoomSettings;
    status: RoomStatus;
    turnDeadline?: number;
    viewerId: string;
};

export type { RoomCloseReason, RoomStatus, RoomView, SeatView };
