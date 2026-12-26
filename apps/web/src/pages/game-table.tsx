import type { RoomView } from "@uno/protocol";
import type { CSSProperties } from "react";
import { useRef } from "react";
import type { Point } from "../table/table-layout";
import { HandControls } from "../components/hand-controls";
import { LeaveButton } from "../components/leave-button";
import { MenuBar } from "../components/menu-bar";
import { RoundResults } from "../components/round-results";
import { TableCanvas } from "../components/table-canvas";
import { TableWindows } from "../components/table-windows";
import { TurnTimer } from "../components/turn-timer";
import { useSession } from "../use-session";
import { useTableLayout } from "../use-table-layout";

type GameTableProps = {
    room: RoomView;
};

const GameTable = (props: GameTableProps) => {
    const { room } = props;

    const hostRef = useRef<HTMLDivElement>(null);
    const connection = useSession((state) => state.connection);
    const latestRoom = useSession((state) => state.room);
    // `room` stays on the last round until the next one is dealt. Clear the
    // results and show the new round's windows for the cards to land in.
    const dealing =
        latestRoom?.game?.phase === "playing" && room.game?.phase !== "playing";
    const tableRoom = dealing ? latestRoom : room;
    const { game } = tableRoom;
    const layout = useTableLayout(
        hostRef,
        game?.players.map((player) => player.id) ?? [],
        room.viewerId
    );
    const viewerSeat = layout?.seats.get(room.viewerId);
    const showResults =
        !dealing &&
        game !== undefined &&
        (game.phase !== "playing" || room.status === "finished");

    return (
        <div
            className={
                layout?.tall === true ? "table-screen tall" : "table-screen"
            }
            ref={hostRef}
            style={
                layout === undefined
                    ? undefined
                    : ({ "--px": `${layout.unit}px` } as CSSProperties)
            }>
            <MenuBar
                status={
                    <>
                        {game !== undefined && <span>Round {game.round}</span>}
                        <TurnTimer />
                    </>
                }>
                {tableRoom.status === "playing" && <LeaveButton room={room} />}
            </MenuBar>
            {layout !== undefined && (
                <div className="table-layer" style={originStyle(layout.origin)}>
                    <TableWindows layout={layout} room={tableRoom} />
                </div>
            )}
            <TableCanvas />
            {viewerSeat !== undefined && layout !== undefined && (
                <div
                    className="table-layer controls-layer"
                    style={originStyle(layout.origin)}>
                    {!dealing && game?.phase === "playing" && (
                        <HandControls room={room} seat={viewerSeat} />
                    )}
                </div>
            )}
            {showResults && layout !== undefined && (
                <RoundResults height={layout.height} room={room} />
            )}
            {connection !== "open" && (
                <p className="reconnecting" role="status">
                    Reconnecting…
                </p>
            )}
        </div>
    );
};

const originStyle = (origin: Point): CSSProperties => {
    const { x, y } = origin;

    return {
        left: x,
        top: y,
    };
};

export { GameTable };
