import type { RoomView } from "@uno/protocol";
import { playableCards } from "@uno/engine";
import { isEmpty } from "lodash-es";

type ControlFlags = {
    animating: boolean;
    awaitingServer: boolean;
};

type TableControls = {
    canDraw: boolean;
    canPass: boolean;
    canPlay: boolean;
    isMyTurn: boolean;
    playableIds: string[];
};

const getControls = (
    room: RoomView | undefined,
    flags: ControlFlags
): TableControls => {
    const { animating, awaitingServer } = flags;

    const game = room?.game;
    const isMyTurn =
        room?.status === "playing" &&
        game?.phase === "playing" &&
        game.currentPlayerId === room.viewerId;
    const ready = isMyTurn && !animating && !awaitingServer;
    const playableIds =
        isMyTurn && game !== undefined
            ? playableCards(game).map((card) => card.id)
            : [];

    return {
        canDraw: ready && game?.turnStage === "play",
        canPass: ready && game?.turnStage === "drawn",
        canPlay: ready && !isEmpty(playableIds),
        isMyTurn,
        playableIds,
    };
};

export type { TableControls };
export { getControls };
