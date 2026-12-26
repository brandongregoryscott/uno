import type { ActionErrorCode, EventView } from "@uno/engine";
import type { RoomView } from "./room-view";

type ServerErrorCode =
    | "cannotKickSelf"
    | "invalidToken"
    | "notEnoughPlayers"
    | "notHost"
    | "playerNotFound"
    | "rateLimited"
    | "tableFull"
    | "wrongStatus"
    | ActionErrorCode;

type SnapshotMessage = {
    room: RoomView;
    type: "snapshot";
};

type EventsMessage = {
    events: EventView[];
    room: RoomView;
    type: "events";
};

type RoomUpdatedMessage = {
    room: RoomView;
    type: "roomUpdated";
};

type RemovedMessage = {
    reason: RemovedReason;
    type: "removed";
};

type RemovedReason = "closed" | "kicked" | "left" | "rematchMissed";

type ServerMessage =
    EventsMessage | RemovedMessage | RoomUpdatedMessage | SnapshotMessage;

export type {
    EventsMessage,
    RemovedMessage,
    RemovedReason,
    RoomUpdatedMessage,
    ServerErrorCode,
    ServerMessage,
    SnapshotMessage,
};
