import type { RoomView } from "@uno/protocol";
import { projectView } from "@uno/engine";
import type { Room } from "./game-store";

const buildRoomView = (
    room: Room,
    viewerId: string,
    connectedIds: ReadonlySet<string>
): RoomView => ({
    closeReason: room.closeReason,
    code: room.code,
    game:
        room.game === undefined ? undefined : projectView(room.game, viewerId),
    hostId: room.hostId,
    nextRoundAt: room.nextRoundAt,
    passwordRequired: room.passwordHash !== null,
    rematchAt: room.rematchAt,
    rematchIds: room.rematchIds ?? [],
    seats: room.seats.map((seat) => ({
        bot: seat.bot === true,
        connected: seat.bot === true || connectedIds.has(seat.id),
        id: seat.id,
        name: seat.name,
    })),
    seq: room.seq,
    serverTime: Date.now(),
    settings: room.settings,
    status: room.status,
    turnDeadline: room.turnDeadline,
    viewerId,
});

export { buildRoomView };
