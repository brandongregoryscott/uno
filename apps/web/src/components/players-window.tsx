import type { RoomView } from "@uno/protocol";
import { MAX_PLAYERS } from "@uno/engine";
import { range } from "lodash-es";
import { sendClientMessage } from "../game-connection";
import { AddBots } from "./add-bots";
import { Window } from "./window";

type PlayersWindowProps = {
    isHost: boolean;
    room: RoomView;
};

const PlayersWindow = (props: PlayersWindowProps) => {
    const { isHost, room } = props;

    const openSeats = MAX_PLAYERS - room.seats.length;

    return (
        <Window
            active={true}
            className="players-window"
            title={`Players, ${room.seats.length} of ${MAX_PLAYERS}`}>
            <ul className="seats">
                {room.seats.map((seat) => {
                    const isViewer = seat.id === room.viewerId;
                    const tags = [
                        isViewer && "you",
                        seat.id === room.hostId && "host",
                        seat.bot && "bot",
                        !seat.connected && "away",
                    ].filter((tag) => tag !== false);

                    const handleRemove = () =>
                        sendClientMessage({ playerId: seat.id, type: "kick" });

                    return (
                        <li key={seat.id}>
                            <i
                                className={
                                    seat.connected ? "dot online" : "dot"
                                }
                            />
                            <span
                                className={
                                    isViewer ? "seat-name you" : "seat-name"
                                }>
                                {seat.name}
                            </span>
                            <span className="muted">{tags.join(", ")}</span>
                            {isHost && !isViewer && (
                                <button
                                    aria-label={`Remove ${seat.name}`}
                                    className="remove"
                                    onClick={handleRemove}
                                    type="button">
                                    ×
                                </button>
                            )}
                        </li>
                    );
                })}
                {range(openSeats).map((index) => (
                    <li className="muted open-seat" key={index}>
                        Open seat
                    </li>
                ))}
            </ul>
            {isHost && <AddBots openSeats={openSeats} />}
        </Window>
    );
};

export { PlayersWindow };
