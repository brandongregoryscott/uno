import type { EventView } from "@uno/engine";
import type { RemovedReason, RoomView } from "@uno/protocol";
import { isEmpty } from "lodash-es";
import { create } from "zustand";

type ConnectionStatus = "closed" | "connecting" | "open";

type QueuedBatch = {
    events: EventView[];
    id: number;
    room: RoomView;
};

type Toast = {
    id: number;
    message: string;
};

type SessionState = {
    animating: boolean;
    awaitingServer: boolean;
    clockOffsetMs: number;
    connection: ConnectionStatus;
    displayedRoom?: RoomView;
    invalidToken: boolean;
    moveText?: string;
    queue: QueuedBatch[];
    removedReason?: RemovedReason;
    room?: RoomView;
    selectedCardId?: string;
    snapshotId: number;
    toast?: Toast;
};

const INITIAL_STATE: SessionState = {
    animating: false,
    awaitingServer: false,
    clockOffsetMs: 0,
    connection: "closed",
    invalidToken: false,
    queue: [],
    snapshotId: 0,
};

const useSession = create<SessionState>()(() => INITIAL_STATE);

let nextId = 1;

const resetSession = () => {
    useSession.setState(INITIAL_STATE, true);
};

const setConnection = (connection: ConnectionStatus) => {
    useSession.setState({ connection });
};

const receiveSnapshot = (room: RoomView) => {
    useSession.setState((state) => ({
        awaitingServer: false,
        clockOffsetMs: clockOffset(room),
        connection: "open",
        displayedRoom: room,
        moveText: undefined,
        queue: [],
        room,
        selectedCardId: keepSelection(undefined, room),
        snapshotId: state.snapshotId + 1,
    }));
};

const receiveEvents = (events: EventView[], room: RoomView) => {
    useSession.setState((state) => ({
        awaitingServer: false,
        clockOffsetMs: clockOffset(room),
        queue: [...state.queue, { events, id: nextId++, room }],
        room,
    }));
};

const receiveRoomUpdate = (room: RoomView) => {
    useSession.setState((state) => ({
        clockOffsetMs: clockOffset(room),
        displayedRoom:
            isEmpty(state.queue) && !state.animating
                ? room
                : state.displayedRoom,
        room,
    }));
};

const receiveRemoved = (removedReason: RemovedReason) => {
    useSession.setState({ removedReason });
};

const markInvalidToken = () => {
    useSession.setState({ invalidToken: true });
};

const markAwaitingServer = () => {
    useSession.setState({ awaitingServer: true });
};

const showToast = (message: string) => {
    useSession.setState({
        awaitingServer: false,
        toast: { id: nextId++, message },
    });
};

// Shown until the next move replaces it.
const announceMove = (moveText: string | undefined) => {
    if (moveText !== undefined) {
        useSession.setState({ moveText });
    }
};

const setAnimating = (animating: boolean) => {
    useSession.setState((state) => ({
        animating,
        displayedRoom:
            !animating && isEmpty(state.queue)
                ? state.room
                : state.displayedRoom,
    }));
};

const completeBatch = (id: number) => {
    useSession.setState((state) => {
        const batch = state.queue.find((item) => item.id === id);
        const queue = state.queue.filter((item) => item.id !== id);

        const displayedRoom = isEmpty(queue)
            ? state.room
            : (batch?.room ?? state.room);

        return {
            displayedRoom,
            queue,
            selectedCardId: keepSelection(state.selectedCardId, displayedRoom),
        };
    });
};

const skipBacklog = () => {
    useSession.setState((state) => ({
        displayedRoom: state.room,
        queue: [],
        selectedCardId: keepSelection(state.selectedCardId, state.room),
    }));
};

const selectCard = (selectedCardId: string | undefined) => {
    useSession.setState({ selectedCardId });
};

// A card that was just drawn is the only one to play, so it starts out picked.
// Otherwise the pick survives other players' moves while it's still in hand.
const keepSelection = (
    selectedCardId: string | undefined,
    room: RoomView | undefined
): string | undefined => {
    const game = room?.game;

    return (
        game?.drawnCardId ??
        game?.hand.find((card) => card.id === selectedCardId)?.id
    );
};

const clockOffset = (room: RoomView) => room.serverTime - Date.now();

export type { ConnectionStatus, QueuedBatch, SessionState };
export {
    announceMove,
    completeBatch,
    markAwaitingServer,
    markInvalidToken,
    receiveEvents,
    receiveRemoved,
    receiveRoomUpdate,
    receiveSnapshot,
    resetSession,
    selectCard,
    setAnimating,
    setConnection,
    showToast,
    skipBacklog,
    useSession,
};
