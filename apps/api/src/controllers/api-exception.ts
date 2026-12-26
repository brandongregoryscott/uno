import type { ApiErrorCode, ServerErrorCode } from "@uno/protocol";
import { HttpException } from "@nestjs/common";

type ErrorCode = ApiErrorCode | ServerErrorCode;

const ERROR_STATUS: Record<ApiErrorCode, number> = {
    gameFull: 409,
    gameInProgress: 409,
    gameNotFound: 404,
    internalError: 500,
    invalidRequest: 400,
    nameTaken: 409,
    notFound: 404,
    rateLimited: 429,
    serverFull: 503,
    wrongPassword: 401,
};

const COMMAND_ERROR_STATUS: Partial<Record<ServerErrorCode, number>> = {
    invalidToken: 401,
    notHost: 403,
    rateLimited: 429,
};

/** An expected failure, sent to the client as `{ error: code }`. */
class ApiException extends HttpException {
    readonly code: ErrorCode;

    constructor(code: ErrorCode, status: number) {
        super({ error: code }, status);
        this.code = code;
    }

    static fromApiError(code: ApiErrorCode): ApiException {
        return new ApiException(code, ERROR_STATUS[code]);
    }

    static fromCommandError(code: ServerErrorCode): ApiException {
        return new ApiException(code, COMMAND_ERROR_STATUS[code] ?? 409);
    }
}

export { ApiException };
