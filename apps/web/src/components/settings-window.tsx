import type { RoomSettings, RoomView } from "@uno/protocol";
import { MIN_PLAYERS } from "@uno/engine";
import { useEffect, useRef, useState } from "react";
import { sendClientMessage } from "../game-connection";
import { SettingsFields } from "./settings-fields";
import { Window } from "./window";

type SettingsWindowProps = {
    isHost: boolean;
    room: RoomView;
};

// How long to show the host's own changes before trusting the server's copy
const DRAFT_MS = 1500;

const SettingsWindow = (props: SettingsWindowProps) => {
    const { isHost, room } = props;

    const [draft, setDraft] = useState<RoomSettings>();
    const draftTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const host = room.seats.find((seat) => seat.id === room.hostId);
    const alone = room.seats.length < MIN_PLAYERS;

    useEffect(() => () => clearTimeout(draftTimer.current), []);

    // Quick presses build on each other instead of waiting for the server
    const handleChange = (settings: RoomSettings) => {
        if (!sendClientMessage({ settings, type: "updateSettings" })) {
            return;
        }

        setDraft(settings);
        clearTimeout(draftTimer.current);
        draftTimer.current = setTimeout(() => setDraft(undefined), DRAFT_MS);
    };

    const handleHostChange = isHost ? handleChange : undefined;

    const handleStart = () => sendClientMessage({ type: "startGame" });

    return (
        <Window className="settings-window" title="Settings">
            <SettingsFields
                onChange={handleHostChange}
                settings={draft ?? room.settings}
            />
            <div className="form-footer">
                <p>
                    {isHost
                        ? alone && "Add a bot or wait for a friend."
                        : `Waiting for ${host?.name ?? "the host"} to start.`}
                </p>
                {isHost && (
                    <button
                        className="button default"
                        disabled={alone}
                        onClick={handleStart}
                        type="button">
                        Start game
                    </button>
                )}
            </div>
        </Window>
    );
};

export { SettingsWindow };
