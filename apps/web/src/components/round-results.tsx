import type { PlayerView } from "@uno/engine";
import type { RoomView } from "@uno/protocol";
import type { CSSProperties } from "react";
import { sortBy } from "lodash-es";
import { CLOSE_REASON_MESSAGES } from "../messages";
import { GameOverActions } from "./game-over-actions";
import { LeftoverCards } from "./leftover-cards";
import { NextRoundCountdown } from "./next-round-countdown";
import { Window } from "./window";

type RoundResultsProps = {
    // Height of the screen in art pixels
    height: number;
    room: RoomView;
};

const FULL_ROW_HEIGHT = 28;

// The menu bar, title bar and footer
const HEIGHT_WITHOUT_ROWS = 84;

const RoundResults = (props: RoundResultsProps) => {
    const { height, room } = props;

    const { game } = room;

    if (game === undefined) {
        return null;
    }

    // There's no result if the game was closed in the middle of a round
    const result = game.lastRoundResult;
    const finished = room.status === "finished" || game.phase === "gameOver";
    const rows = sortBy(game.players, (player) => -player.score);
    const dense = rows.length * FULL_ROW_HEIGHT > height - HEIGHT_WITHOUT_ROWS;

    return (
        <div className="overlay">
            <Window
                active={true}
                className={dense ? "results dense" : "results"}
                title={title(room)}>
                {room.closeReason !== undefined && (
                    <p>{CLOSE_REASON_MESSAGES[room.closeReason]}</p>
                )}
                <table>
                    <tbody>
                        {rows.map((player, index) => (
                            <tr
                                key={player.id}
                                style={{ "--row": index } as CSSProperties}>
                                <th scope="row">
                                    <span className="result-name">
                                        {playerName(room, player)}
                                    </span>
                                    {result !== undefined && (
                                        <span className="result-left">
                                            {player.id === result.winnerId
                                                ? "Went out"
                                                : `Held ${result.cardTotals[player.id] ?? 0}`}
                                        </span>
                                    )}
                                </th>
                                <td className="result-cards">
                                    <LeftoverCards
                                        cards={result?.hands[player.id] ?? []}
                                    />
                                </td>
                                <td className="result-change">
                                    {player.id === result?.winnerId && (
                                        <span>+{result.points}</span>
                                    )}
                                </td>
                                <td className="result-score">{player.score}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <footer className="results-footer">
                    {finished ? (
                        <GameOverActions room={room} />
                    ) : (
                        <NextRoundCountdown nextRoundAt={room.nextRoundAt} />
                    )}
                </footer>
            </Window>
        </div>
    );
};

const playerName = (room: RoomView, player: PlayerView) =>
    player.id === room.viewerId ? "You" : player.name;

const title = (room: RoomView) => {
    const { game } = room;
    const winnerId = game?.winnerId ?? game?.lastRoundResult?.winnerId;
    const winner = game?.players.find((player) => player.id === winnerId);

    if (winner === undefined || room.closeReason !== undefined) {
        return "Game over";
    }

    const wins = `${playerName(room, winner)} ${winner.id === room.viewerId ? "win" : "wins"}`;

    return game?.winnerId === undefined
        ? `${wins} round ${game?.round ?? ""}`
        : `${wins} the game!`;
};

export { RoundResults };
