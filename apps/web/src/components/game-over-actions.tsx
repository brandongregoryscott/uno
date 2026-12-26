import type { RoomView } from "@uno/protocol";
import { Link } from "wouter";
import { sendClientMessage } from "../game-connection";
import { useCountdown } from "../use-countdown";

type GameOverActionsProps = { room: RoomView };

const GameOverActions = (props: GameOverActionsProps) => {
    const { room } = props;

    const secondsLeft = useCountdown(room.rematchAt);

    if (room.rematchAt === undefined) {
        return (
            <Link className="button default" href="/">
                New game
            </Link>
        );
    }

    const ready = room.rematchIds.includes(room.viewerId);

    return (
        <>
            <p role="status">
                {room.rematchIds.length} of {room.seats.length} ready
                {secondsLeft !== undefined && `, ${secondsLeft}s left`}
            </p>
            <Link className="button" href="/" onClick={handleLeave}>
                Leave
            </Link>
            <button
                className="button default"
                disabled={ready}
                onClick={handleRematch}
                type="button">
                {ready ? "Ready" : "Play again"}
            </button>
        </>
    );
};

const handleRematch = () => sendClientMessage({ type: "rematch" });

const handleLeave = () => sendClientMessage({ type: "leave" });

export { GameOverActions };
