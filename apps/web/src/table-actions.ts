import type { Color } from "@uno/engine";
import type { ClientGameAction } from "@uno/protocol";
import { isWild } from "@uno/engine";
import { sendClientMessage } from "./game-connection";
import { getControls } from "./get-controls";
import { getUnoMove } from "./get-uno-move";
import { SERVER_ERROR_MESSAGES } from "./messages";
import {
    markAwaitingServer,
    selectCard,
    showToast,
    useSession,
} from "./use-session";

class TableActions {
    static pass() {
        if (currentControls().canPass) {
            sendAction({ type: "pass" });
        }
    }

    static playSelected(color?: Color) {
        const { displayedRoom, selectedCardId } = useSession.getState();
        const card = displayedRoom?.game?.hand.find(
            ({ id }) => id === selectedCardId
        );

        if (card === undefined || !currentControls().canPlay) {
            return;
        }

        if (isWild(card) && color === undefined) {
            showToast(SERVER_ERROR_MESSAGES.colorRequired);

            return;
        }

        sendAction({ cardId: card.id, color, type: "play" });
    }

    static tapDeck() {
        if (currentControls().canDraw) {
            sendAction({ type: "draw" });
        }
    }

    static tapHandCard(cardId: string) {
        const controls = currentControls();

        if (!controls.canDraw && !controls.canPass) {
            return;
        }

        if (!controls.playableIds.includes(cardId)) {
            showToast(
                controls.canPass
                    ? SERVER_ERROR_MESSAGES.mustPlayDrawnCard
                    : SERVER_ERROR_MESSAGES.cardNotPlayable
            );

            return;
        }

        if (useSession.getState().selectedCardId === cardId) {
            this.playSelected();

            return;
        }

        selectCard(cardId);
    }

    static unoMove() {
        const move = getUnoMove(useSession.getState().room);

        // Doesn't hold up the player's turn like other moves
        if (move !== undefined) {
            sendClientMessage({ action: move, type: "action" });
        }
    }
}

const sendAction = (action: ClientGameAction) => {
    if (sendClientMessage({ action, type: "action" })) {
        markAwaitingServer();
    }
};

const currentControls = () => {
    const state = useSession.getState();

    return getControls(state.displayedRoom, state);
};

export { TableActions };
