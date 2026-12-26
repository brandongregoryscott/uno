import type { GameSummaryResponse } from "@uno/protocol";
import { useCallback, useEffect, useState } from "react";
import { Link } from "wouter";
import type { SeatValues } from "../components/seat-form";
import type { ClientApiError } from "../games-api";
import type { StoredSeat } from "../stored-seat";
import { Analytics } from "../analytics";
import { MessagePage } from "../components/message-page";
import { Page } from "../components/page";
import { SeatForm } from "../components/seat-form";
import { GamesApi } from "../games-api";
import { API_ERROR_MESSAGES } from "../messages";
import { saveSeat } from "../stored-seat";

type JoinFormProps = {
    code: string;
    notice?: string;
    onJoin: (seat: StoredSeat) => void;
};

const GONE: readonly ClientApiError[] = ["gameNotFound", "notFound"];

const JoinForm = (props: JoinFormProps) => {
    const { code, notice, onJoin } = props;

    const [summary, setSummary] = useState<GameSummaryResponse>();
    const [loadError, setLoadError] = useState<ClientApiError>();

    const load = useCallback(
        () =>
            GamesApi.summary(code).then((result) => {
                setSummary(result.ok ? result.data : undefined);
                setLoadError(result.ok ? undefined : result.error);
            }),
        [code]
    );

    useEffect(() => void load(), [load]);

    const handleReload = () => void load();

    const handleSubmit = async (values: SeatValues) => {
        const result = await GamesApi.join(code, {
            name: values.name,
            password: values.secret,
        });

        if (!result.ok) {
            return API_ERROR_MESSAGES[result.error];
        }

        const seat = {
            playerId: result.data.playerId,
            token: result.data.token,
        };

        Analytics.track("Game Joined", {});
        saveSeat(code, seat);
        onJoin(seat);

        return undefined;
    };

    const newGame = (
        <Link className="button default" href="/">
            New game
        </Link>
    );

    if (loadError !== undefined) {
        const gone = GONE.includes(loadError);

        return (
            <MessagePage
                message={API_ERROR_MESSAGES[loadError]}
                title={gone ? "Game not found" : "Can't open the game"}>
                {gone ? (
                    newGame
                ) : (
                    <button
                        className="button default"
                        onClick={handleReload}
                        type="button">
                        Try again
                    </button>
                )}
            </MessagePage>
        );
    }

    if (summary === undefined) {
        return (
            <MessagePage message="Looking for the game…" title="Join game" />
        );
    }

    if (summary.status !== "lobby") {
        return (
            <MessagePage
                message={[notice, API_ERROR_MESSAGES.gameInProgress]
                    .filter((text) => text !== undefined)
                    .join(" ")}
                title="Too late to join">
                {newGame}
            </MessagePage>
        );
    }

    if (summary.playerCount >= summary.maxPlayers) {
        return (
            <MessagePage
                message={API_ERROR_MESSAGES.gameFull}
                title="Table full">
                <button className="button" onClick={handleReload} type="button">
                    Check again
                </button>
                {newGame}
            </MessagePage>
        );
    }

    return (
        <Page>
            <SeatForm
                intro={
                    notice ??
                    `${summary.playerCount} of ${summary.maxPlayers} seats taken.`
                }
                onSubmit={handleSubmit}
                secret={summary.passwordRequired ? "required" : "hidden"}
                submitLabel="Join"
                submittingLabel="Joining…"
                title="Join game"
            />
        </Page>
    );
};

export { JoinForm };
