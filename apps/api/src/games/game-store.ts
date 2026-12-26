import type { GameState } from "@uno/engine";
import type { RoomCloseReason, RoomSettings, RoomStatus } from "@uno/protocol";

type GameStore = {
    count(): number;
    delete(code: string): void;
    get(code: string): Room | undefined;
    list(): Room[];
    save(room: Room): void;
};

type Seat = {
    bot?: boolean;
    id: string;
    name: string;
    tokenHash: string;
};

type Room = {
    closeReason?: RoomCloseReason;
    code: string;
    createdAt: number;
    finishedAt?: number;
    game?: GameState;
    hostId: string;
    lastActivityAt: number;
    nextRoundAt?: number;
    passwordHash: null | string;
    rematchAt?: number;
    rematchIds?: string[];
    seats: Seat[];
    seq: number;
    settings: RoomSettings;
    startedAt?: number;
    status: RoomStatus;
    turnDeadline?: number;
};

class InMemoryGameStore implements GameStore {
    readonly #rooms = new Map<string, Room>();

    count(): number {
        return this.#rooms.size;
    }

    delete(code: string) {
        this.#rooms.delete(code);
    }

    get(code: string): Room | undefined {
        const room = this.#rooms.get(code);

        return room === undefined ? undefined : structuredClone(room);
    }

    list(): Room[] {
        return [...this.#rooms.values()].map((room) => structuredClone(room));
    }

    save(room: Room) {
        this.#rooms.set(room.code, structuredClone(room));
    }
}

export type { GameStore, Room, Seat };
export { InMemoryGameStore };
