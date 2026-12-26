import { useEffect, useState } from "react";
import { Link, useParams } from "wouter";
import type { StoredSeat } from "../stored-seat";
import { MessagePage } from "../components/message-page";
import { GameConnection } from "../game-connection";
import { CLOSE_REASON_MESSAGES, REMOVED_MESSAGES } from "../messages";
import { loadSeat } from "../stored-seat";
import { resetSession, useSession } from "../use-session";
import { GameTable } from "./game-table";
import { JoinForm } from "./join-form";
import { Lobby } from "./lobby";

type GameRouteParams = {
    code: string;
};

const GamePage = () => {
    const { code } = useParams<GameRouteParams>();
    const [seat, setSeat] = useState<StoredSeat | undefined>(() =>
        loadSeat(code)
    );
    const room = useSession((state) => state.displayedRoom ?? state.room);
    const latestStatus = useSession((state) => state.room?.status);
    const removedReason = useSession((state) => state.removedReason);
    const invalidToken = useSession((state) => state.invalidToken);
    const token = seat?.token;

    useEffect(() => {
        if (token === undefined) {
            return;
        }

        resetSession();

        const connection = new GameConnection(code, token);

        connection.open();

        return () => {
            connection.close();
            resetSession();
        };
    }, [code, token]);

    const handleJoin = (joined: StoredSeat) => setSeat(joined);

    if (seat === undefined || invalidToken) {
        return (
            <JoinForm
                code={code}
                notice={
                    invalidToken
                        ? "Your seat in this game is no longer available."
                        : undefined
                }
                onJoin={handleJoin}
            />
        );
    }

    if (
        removedReason !== undefined &&
        (room?.game === undefined || removedReason === "rematchMissed")
    ) {
        return (
            <MessagePage
                message={
                    room?.closeReason === undefined
                        ? REMOVED_MESSAGES[removedReason]
                        : CLOSE_REASON_MESSAGES[room.closeReason]
                }
                title="Game closed">
                <Link className="button default" href="/">
                    New game
                </Link>
            </MessagePage>
        );
    }

    if (room === undefined) {
        return <MessagePage message="Connecting…" title="Uno" />;
    }

    if (latestStatus === "lobby") {
        return <Lobby room={room} />;
    }

    return <GameTable room={room} />;
};

export { GamePage };
