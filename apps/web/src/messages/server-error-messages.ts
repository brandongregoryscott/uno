import type { ServerErrorCode } from "@uno/protocol";

const SERVER_ERROR_MESSAGES: Record<ServerErrorCode, string> = {
    cannotCallUno: "You can't call Uno right now.",
    cannotCatch: "Too late to catch them.",
    cannotKickSelf: "You can't kick yourself.",
    cardNotInHand: "That card isn't in your hand.",
    cardNotPlayable: "You can't play that card right now.",
    colorRequired: "Pick a color for your wild card.",
    gameOver: "The game is over.",
    invalidToken: "Your seat is no longer valid.",
    mustPlayDrawnCard: "You can only play the card you just drew.",
    notEnoughPlayers: "You need at least 2 players to start.",
    notHost: "Only the host can do that.",
    notYourTurn: "It's not your turn.",
    playerNotFound: "That player already left.",
    rateLimited: "Slow down!",
    roundInProgress: "The round is still going.",
    roundNotInProgress: "Wait for the next round to start.",
    tableFull: "The table is full.",
    unknownPlayer: "You're not seated at this table.",
    wrongStatus: "You can't do that right now.",
    wrongTurnStage: "You can't do that right now.",
};

export { SERVER_ERROR_MESSAGES };
