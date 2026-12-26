import type { ClientApiError } from "../games-api";

const API_ERROR_MESSAGES: Record<ClientApiError, string> = {
    gameFull: "This table is full.",
    gameInProgress: "This game has already started.",
    gameNotFound: "That game doesn't exist or has expired.",
    internalError: "Something went wrong. Try again.",
    invalidRequest: "Check your name and secret (at least 4 characters).",
    nameTaken: "Someone at the table already has that name.",
    networkError: "Can't reach the server. Check your connection.",
    notFound: "That game doesn't exist or has expired.",
    rateLimited: "Too many attempts. Wait a few minutes and try again.",
    serverFull: "The server is busy right now. Try again later.",
    wrongPassword: "Wrong secret.",
};

export { API_ERROR_MESSAGES };
