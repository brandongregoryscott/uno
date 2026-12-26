import type { RoomSettings } from "@uno/protocol";
import { DEFAULT_ROOM_SETTINGS } from "@uno/protocol";
import { useState } from "react";
import { useLocation } from "wouter";
import type { SeatValues } from "../components/seat-form";
import { Analytics } from "../analytics";
import { Page } from "../components/page";
import { SeatForm } from "../components/seat-form";
import { SettingsFields } from "../components/settings-fields";
import { GamesApi } from "../games-api";
import { API_ERROR_MESSAGES } from "../messages";
import { saveSeat } from "../stored-seat";

const HomePage = () => {
    const [, navigate] = useLocation();
    const [settings, setSettings] = useState<RoomSettings>(
        DEFAULT_ROOM_SETTINGS
    );

    const handleSettingsChange = (changed: RoomSettings) =>
        setSettings(changed);

    const handleSubmit = async (values: SeatValues) => {
        const result = await GamesApi.create({
            name: values.name,
            password: values.secret,
            settings,
        });

        if (!result.ok) {
            return API_ERROR_MESSAGES[result.error];
        }

        Analytics.track("Game Created", {
            hasPassword: values.secret !== undefined,
        });
        saveSeat(result.data.code, {
            playerId: result.data.playerId,
            token: result.data.token,
        });
        navigate(`/g/${result.data.code}`);

        return undefined;
    };

    return (
        <Page>
            <SeatForm
                intro="Match the color or the number. Get rid of your cards first."
                onSubmit={handleSubmit}
                secret="optional"
                submitLabel="Create game"
                submittingLabel="Creating…"
                title="New game">
                <SettingsFields
                    onChange={handleSettingsChange}
                    settings={settings}
                />
            </SeatForm>
        </Page>
    );
};

export { HomePage };
