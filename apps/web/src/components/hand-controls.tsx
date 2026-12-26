import type { RoomView } from "@uno/protocol";
import type { SeatLayout } from "../table/table-layout";
import { getControls } from "../get-controls";
import { getUnoMove } from "../get-uno-move";
import { place } from "../table/place";
import { useSession } from "../use-session";
import { HandActions } from "./hand-actions";

type HandControlsProps = {
    room: RoomView;
    seat: SeatLayout;
};

// What the viewer reads and presses in their own window, on top of the cards.
const HandControls = (props: HandControlsProps) => {
    const { room, seat } = props;

    const animating = useSession((state) => state.animating);
    const awaitingServer = useSession((state) => state.awaitingServer);
    const latestRoom = useSession((state) => state.room);
    const moveText = useSession((state) => state.moveText);
    const selectedCardId = useSession((state) => state.selectedCardId);
    const { game } = room;

    if (game === undefined) {
        return null;
    }

    const controls = getControls(room, { animating, awaitingServer });
    const unoMove = getUnoMove(latestRoom);
    const selected = game.hand.find((card) => card.id === selectedCardId);

    return (
        <div className="hand-controls" style={place(seat.window)}>
            {controls.isMyTurn || unoMove !== undefined ? (
                <HandActions
                    controls={controls}
                    drawn={game.turnStage === "drawn"}
                    selected={selected}
                    unoMove={unoMove}
                />
            ) : (
                <p className="hand-message" role="status">
                    {moveText ?? waitingText(room)}
                </p>
            )}
        </div>
    );
};

const waitingText = (room: RoomView) => {
    const { game } = room;

    const current = game?.players.find(({ id }) => id === game.currentPlayerId);

    return current === undefined ? "" : `${current.name}'s turn.`;
};

export { HandControls };
