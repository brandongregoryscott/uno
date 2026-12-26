import type { GameEvent } from "@uno/engine";
import type { RemovedReason } from "@uno/protocol";
import type { GameStore, Room } from "./game-store";

type RoomNotifier = {
    roomChanged(room: Room, events: GameEvent[]): void;
    roomDeleted(code: string): void;
    seatRemoved(code: string, playerId: string, reason: RemovedReason): void;
};

// Saves room changes and tells the connected players about them.
class RoomPublisher {
    readonly #notifier: RoomNotifier;

    readonly #store: GameStore;

    constructor(store: GameStore, notifier: RoomNotifier) {
        this.#store = store;
        this.#notifier = notifier;
    }

    delete(code: string) {
        this.#store.delete(code);
        this.#notifier.roomDeleted(code);
    }

    publish(room: Room, events: GameEvent[] = []) {
        room.seq += 1;
        this.#store.save(room);
        this.#notifier.roomChanged(room, events);
    }

    seatRemoved(code: string, playerId: string, reason: RemovedReason) {
        this.#notifier.seatRemoved(code, playerId, reason);
    }
}

export type { RoomNotifier };
export { RoomPublisher };
