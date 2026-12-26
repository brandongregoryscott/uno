import type { GameView, PlayerView } from "@uno/engine";
import type { CSSProperties } from "react";
import type { SeatLayout } from "../table/table-layout";
import { artPixels, place } from "../table/place";
import { Window } from "./window";

type OpponentWindowProps = {
    connected: boolean;
    game: GameView;
    player: PlayerView;
    seat: SeatLayout;
};

type OpponentStatusOptions = Pick<
    OpponentWindowProps,
    "connected" | "game" | "player"
>;

type OpponentStatus = {
    alert: boolean;
    text: string;
};

// From the fan of cards to the number of them
const COUNT_GAP = 4;

const OpponentWindow = (props: OpponentWindowProps) => {
    const { game, player, seat } = props;

    const countX =
        seat.center.x - seat.window.x + seat.cardsWidth / 2 + COUNT_GAP;
    const { alert, text } = opponentStatus(props);

    return (
        <Window
            active={
                game.phase === "playing" && game.currentPlayerId === player.id
            }
            className={seat.showCards ? "opponent with-cards" : "opponent"}
            style={
                {
                    ...place(seat.window),
                    "--count-x": artPixels(countX),
                } as CSSProperties
            }
            title={player.name}>
            <p
                aria-label={
                    player.handSize === 1
                        ? "1 card"
                        : `${player.handSize} cards`
                }
                className="opponent-count"
                role="img">
                {!seat.showCards && <i className="card-icon" />}
                <span>
                    {seat.showCards && "x"}
                    {player.handSize}
                </span>
            </p>
            <p className={alert ? "opponent-status alert" : "opponent-status"}>
                {text}
            </p>
        </Window>
    );
};

const opponentStatus = (options: OpponentStatusOptions): OpponentStatus => {
    const { connected, game, player } = options;

    if (game.phase === "playing" && player.handSize === 1) {
        return {
            alert: true,
            text: player.id === game.unoTargetId ? "Catch!" : "Uno!",
        };
    }

    return {
        alert: false,
        text: connected ? `${player.score} pts` : "Away",
    };
};

export { OpponentWindow };
