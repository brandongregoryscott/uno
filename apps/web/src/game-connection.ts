import type {
    ClientMessage,
    ServerErrorCode,
    ServerMessage,
} from "@uno/protocol";
import { isEmpty } from "lodash-es";
import { API_URL } from "./api-url";
import { API_ERROR_MESSAGES, SERVER_ERROR_MESSAGES } from "./messages";
import { clearSeat } from "./stored-seat";
import {
    markInvalidToken,
    receiveEvents,
    receiveRemoved,
    receiveRoomUpdate,
    receiveSnapshot,
    setConnection,
    showToast,
} from "./use-session";

type CommandErrorBody = {
    error?: ServerErrorCode;
};

const MAX_RETRY_DELAY_MS = 10_000;

const UNAUTHORIZED = 401;

let activeConnection: GameConnection | undefined;

class GameConnection {
    readonly #code: string;

    readonly #token: string;

    #abort?: AbortController;

    #attempt = 0;

    #open = false;

    #retryTimer?: ReturnType<typeof setTimeout>;

    #stopped = false;

    constructor(code: string, token: string) {
        this.#code = code;
        this.#token = token;
    }

    close() {
        this.#stopped = true;
        clearTimeout(this.#retryTimer);
        this.#abort?.abort();

        if (activeConnection === this) {
            activeConnection = undefined;
        }
    }

    open() {
        activeConnection = this;
        void this.#connect();
    }

    send(message: ClientMessage): boolean {
        if (!this.#open) {
            return false;
        }

        void this.#post(message);

        return true;
    }

    async #connect() {
        setConnection("connecting");

        const abort = new AbortController();

        this.#abort = abort;

        const status = await this.#stream(abort.signal).catch(
            () => "disconnected" as const
        );

        this.#open = false;
        setConnection("closed");

        if (status === "unauthorized") {
            this.#rejectToken();

            return;
        }

        if (this.#stopped) {
            return;
        }

        const delay = Math.min(1000 * 2 ** this.#attempt, MAX_RETRY_DELAY_MS);

        this.#attempt += 1;
        this.#retryTimer = setTimeout(() => void this.#connect(), delay);
    }

    #handle(message: ServerMessage) {
        switch (message.type) {
            case "events":
                receiveEvents(message.events, message.room);
                break;
            case "removed":
                this.#stopped = true;
                clearSeat(this.#code);
                receiveRemoved(message.reason);
                break;
            case "roomUpdated":
                receiveRoomUpdate(message.room);
                break;
            case "snapshot":
                this.#attempt = 0;
                this.#open = true;
                receiveSnapshot(message.room);
                break;
        }
    }

    #headers(): Record<string, string> {
        return { Authorization: `Bearer ${this.#token}` };
    }

    async #post(message: ClientMessage) {
        try {
            const response = await fetch(this.#url("commands"), {
                body: JSON.stringify(message),
                headers: {
                    ...this.#headers(),
                    "Content-Type": "application/json",
                },
                method: "POST",
            });

            if (response.status === UNAUTHORIZED) {
                this.close();
                this.#rejectToken();

                return;
            }

            if (!response.ok) {
                const body = (await response.json()) as CommandErrorBody;

                showToast(
                    body.error === undefined
                        ? API_ERROR_MESSAGES.internalError
                        : SERVER_ERROR_MESSAGES[body.error]
                );
            }
        } catch {
            showToast(API_ERROR_MESSAGES.networkError);
        }
    }

    async #readStream(body: ReadableStream<Uint8Array>) {
        const reader = body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        for (;;) {
            const { done, value } = await reader.read();

            if (done) {
                return;
            }

            buffer += decoder
                .decode(value, { stream: true })
                .replaceAll("\r\n", "\n");

            const frames = buffer.split("\n\n");

            buffer = frames.pop() ?? "";

            for (const frame of frames) {
                const data = frame
                    .split("\n")
                    .filter((line) => line.startsWith("data:"))
                    .map((line) => line.slice("data:".length).trimStart())
                    .join("\n");

                if (!isEmpty(data)) {
                    this.#handle(JSON.parse(data) as ServerMessage);
                }
            }
        }
    }

    #rejectToken() {
        this.#stopped = true;
        clearSeat(this.#code);
        markInvalidToken();
    }

    async #stream(signal: AbortSignal) {
        const response = await fetch(this.#url("events"), {
            headers: this.#headers(),
            signal,
        });

        if (response.status === UNAUTHORIZED) {
            return "unauthorized";
        }

        if (response.ok && response.body !== null) {
            await this.#readStream(response.body);
        }

        return "disconnected";
    }

    #url(resource: "commands" | "events"): string {
        return `${API_URL}/games/${this.#code}/${resource}`;
    }
}

const sendClientMessage = (message: ClientMessage): boolean =>
    activeConnection?.send(message) ?? false;

export { GameConnection, sendClientMessage };
