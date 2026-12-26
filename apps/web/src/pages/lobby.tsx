import type { RoomView } from "@uno/protocol";
import { InviteWindow } from "../components/invite-window";
import { Page } from "../components/page";
import { PlayersWindow } from "../components/players-window";
import { SettingsWindow } from "../components/settings-window";
import { sendClientMessage } from "../game-connection";

type LobbyProps = {
    room: RoomView;
};

const Lobby = (props: LobbyProps) => {
    const { room } = props;

    const isHost = room.hostId === room.viewerId;

    const handleLeave = () => sendClientMessage({ type: "leave" });

    return (
        <Page
            menu={
                <button
                    className="menu-item"
                    onClick={handleLeave}
                    type="button">
                    Leave
                </button>
            }>
            <div className="lobby">
                <PlayersWindow isHost={isHost} room={room} />
                <InviteWindow passwordRequired={room.passwordRequired} />
                <SettingsWindow isHost={isHost} room={room} />
            </div>
        </Page>
    );
};

export { Lobby };
