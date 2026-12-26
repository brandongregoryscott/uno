import type { RoomCloseReason } from "@uno/protocol";
import { isEmpty } from "lodash-es";
import { posthog } from "posthog-js";
import { hideGameCodes } from "./hide-game-codes";

type GameProperties = {
    botCount: number;
    humanCount: number;
    /** Every player reports each game, so filter to the host to count games. */
    isHost: boolean;
};

type AnalyticsEvents = {
    "Game Created": {
        hasPassword: boolean;
    };
    "Game Finished": {
        /** Set when the server closed the game before anyone won. */
        closeReason?: RoomCloseReason;
    } & GameProperties;
    "Game Joined": Record<string, never>;
    "Game Started": {
        isRematch: boolean;
    } & GameProperties;
};

const POSTHOG_KEY =
    (import.meta.env.VITE_POSTHOG_KEY as string | undefined) ?? "";

const POSTHOG_HOST =
    (import.meta.env.VITE_POSTHOG_HOST as string | undefined) ??
    "https://us.i.posthog.com";

class Analytics {
    /** Page views are recorded from here on, including moves between pages. */
    static start() {
        if (isEmpty(POSTHOG_KEY)) {
            return;
        }

        posthog.init(POSTHOG_KEY, {
            // Skips the feature flags and remote settings we don't use.
            advanced_disable_flags: true,
            api_host: POSTHOG_HOST,
            autocapture: false,
            before_send: hideGameCodes,
            capture_pageview: "history_change",
            // Nothing is stored in the browser. This also has to be on in PostHog's project settings.
            cookieless_mode: "always",
            disable_external_dependency_loading: true,
            disable_session_recording: true,
            person_profiles: "never",
            rageclick: false,
        });
    }

    static track<TName extends keyof AnalyticsEvents>(
        name: TName,
        properties: AnalyticsEvents[TName]
    ) {
        if (isEmpty(POSTHOG_KEY)) {
            return;
        }

        posthog.capture(name, properties);
    }
}

export { Analytics };
