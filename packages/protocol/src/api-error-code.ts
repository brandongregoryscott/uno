type ApiErrorCode =
    | "gameFull"
    | "gameInProgress"
    | "gameNotFound"
    | "internalError"
    | "invalidRequest"
    | "nameTaken"
    | "notFound"
    | "rateLimited"
    | "serverFull"
    | "wrongPassword";

type ApiErrorResponse = {
    error: ApiErrorCode;
};

export type { ApiErrorCode, ApiErrorResponse };
