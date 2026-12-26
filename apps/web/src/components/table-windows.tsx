import type { RoomView } from "@uno/protocol";
import { isEmpty } from "lodash-es";
import type { Point, Rect, TableLayout } from "../table/table-layout";
import { getControls } from "../get-controls";
import { at, place } from "../table/place";
import { CARD_HEIGHT, CARD_WIDTH, deckStackWidth } from "../table/table-layout";
import { useSession } from "../use-session";
import { CurrentColor } from "./current-color";
import { DirectionArrow } from "./direction-arrow";
import { OpponentWindow } from "./opponent-window";
import { Window } from "./window";

type TableWindowsProps = {
    layout: TableLayout;
    room: RoomView;
};

const PILE_FRAME_GAP = 3;

// Everything on the table that sits behind the cards.
const TableWindows = (props: TableWindowsProps) => {
    const { layout, room } = props;

    const animating = useSession((state) => state.animating);
    const awaitingServer = useSession((state) => state.awaitingServer);
    const { game } = room;
    const viewerSeat = layout.seats.get(room.viewerId);

    if (game === undefined) {
        return null;
    }

    const { canDraw, isMyTurn, playableIds } = getControls(room, {
        animating,
        awaitingServer,
    });
    const viewer = game.players.find((player) => player.id === room.viewerId);

    return (
        <>
            {game.players.map((player) => {
                const seat = layout.seats.get(player.id);

                return seat === undefined || seat.isViewer ? null : (
                    <OpponentWindow
                        connected={
                            room.seats.find(({ id }) => id === player.id)
                                ?.connected ?? false
                        }
                        game={game}
                        key={player.id}
                        player={player}
                        seat={seat}
                    />
                );
            })}
            <Window
                icon={
                    // With two players, both directions are the same
                    game.players.length > 2 && (
                        <DirectionArrow direction={game.direction} />
                    )
                }
                style={place(layout.table)}
                title={`First to ${game.settings.targetScore}`}
            />
            <p className="caption deck-caption" style={at(layout.deck)}>
                Deck <span>{game.deckSize}</span>
            </p>
            <p className="caption color-caption" style={at(layout.discard)}>
                <CurrentColor color={game.currentColor} />
            </p>
            {canDraw && isEmpty(playableIds) && (
                <div
                    className="pile-frame"
                    style={place(
                        pileFrame(layout.deck, deckStackWidth(game.deckSize))
                    )}
                />
            )}
            {viewerSeat !== undefined && (
                <Window
                    active={isMyTurn}
                    style={place(viewerSeat.window)}
                    title={`Your hand, ${viewer?.score ?? 0} pts`}
                />
            )}
        </>
    );
};

const pileFrame = (pile: Point, stackWidth: number): Rect => {
    const { x, y } = pile;

    return {
        height: CARD_HEIGHT + PILE_FRAME_GAP * 2,
        width: CARD_WIDTH + stackWidth + PILE_FRAME_GAP * 2,
        x: x - CARD_WIDTH / 2 - PILE_FRAME_GAP,
        y: y - CARD_HEIGHT / 2 - PILE_FRAME_GAP,
    };
};

export { TableWindows };
