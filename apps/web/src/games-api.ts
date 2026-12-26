import type {
    ApiErrorCode,
    CreateGameRequest,
    GameSummaryResponse,
    JoinGameRequest,
    SeatResponse,
} from "@uno/protocol";
import { API_URL } from "./api-url";

type ClientApiError = "networkError" | ApiErrorCode;

type ApiResult<T> =
    { data: T; ok: true } | { error: ClientApiError; ok: false };

type ErrorBody = {
    error?: ApiErrorCode;
};

class GamesApi {
    static create(body: CreateGameRequest) {
        return request<SeatResponse>("/games", {
            body: JSON.stringify(body),
            method: "POST",
        });
    }

    static join(code: string, body: JoinGameRequest) {
        return request<SeatResponse>(`/games/${code}/join`, {
            body: JSON.stringify(body),
            method: "POST",
        });
    }

    static summary(code: string) {
        return request<GameSummaryResponse>(`/games/${code}`);
    }
}

const request = async <T>(
    path: string,
    init: RequestInit = {}
): Promise<ApiResult<T>> => {
    try {
        const response = await fetch(`${API_URL}${path}`, {
            ...init,
            headers:
                init.body === undefined
                    ? undefined
                    : { "Content-Type": "application/json" },
        });
        const body = (await response.json()) as unknown;

        if (!response.ok) {
            return {
                error: (body as ErrorBody).error ?? "internalError",
                ok: false,
            };
        }

        return { data: body as T, ok: true };
    } catch {
        return { error: "networkError", ok: false };
    }
};

export type { ApiResult, ClientApiError };
export { GamesApi };
