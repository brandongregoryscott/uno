import { first, isEmpty } from "lodash-es";
import type {
    ActionErrorCode,
    ActionFailure,
    ActionResult,
    GameAction,
    GameEvent,
    GameState,
    PlayAction,
    PlayerState,
} from "./game-state";
import { advanceTurn } from "./advance-turn";
import { isWild } from "./card";
import { currentPlayer } from "./current-player";
import { drawCards } from "./draw-cards";
import { endRound } from "./end-round";
import {
    hitCurrentPlayer,
    reverseDirection,
    reversesDirection,
} from "./hit-current-player";
import { canCallUnoEarly, isPlayable, tableOf } from "./playable-cards";
import { startRound } from "./start-round";

const CAUGHT_CARD_COUNT = 2;

const applyAction = (
    state: GameState,
    playerId: string,
    action: GameAction
): ActionResult => {
    if (state.phase === "gameOver") {
        return fail("gameOver");
    }

    if (state.phase !== "playing") {
        return fail("roundNotInProgress");
    }

    const draft = structuredClone(state);
    const player = draft.players.find(({ id }) => id === playerId);

    if (player === undefined) {
        return fail("unknownPlayer");
    }

    const events: GameEvent[] = [];
    const error = handleAction(draft, player, action, events);

    if (error !== undefined) {
        return fail(error);
    }

    return { events, ok: true, state: draft };
};

const startNextRound = (state: GameState): ActionResult => {
    if (state.phase === "gameOver") {
        return fail("gameOver");
    }

    if (state.phase === "playing") {
        return fail("roundInProgress");
    }

    const draft = structuredClone(state);

    draft.dealerIndex = (draft.dealerIndex + 1) % draft.players.length;

    return { events: startRound(draft), ok: true, state: draft };
};

const handleAction = (
    draft: GameState,
    player: PlayerState,
    action: GameAction,
    events: GameEvent[]
): ActionErrorCode | undefined => {
    // These two are races, so they don't wait for a turn
    if (action.type === "catchUno") {
        return catchUno(draft, player, action.playerId, events);
    }

    if (action.type === "callUno") {
        return callUno(draft, player, events);
    }

    if (player !== currentPlayer(draft)) {
        return "notYourTurn";
    }

    switch (action.type) {
        case "draw":
            return drawForTurn(draft, player, events);
        case "pass":
            return pass(draft, player, events);
        case "play":
            return playCard(draft, player, action, events);
        case "timeout":
            return playTimeout(draft, player, events);
    }
};

const callUno = (
    draft: GameState,
    player: PlayerState,
    events: GameEvent[]
): ActionErrorCode | undefined => {
    if (draft.unoTargetId === player.id) {
        draft.unoTargetId = undefined;
    } else if (
        player === currentPlayer(draft) &&
        draft.unoCallerId === undefined &&
        canCallUnoEarly({
            ...tableOf(draft),
            drawnCardId: draft.drawnCardId,
            hand: player.hand,
            turnStage: draft.turnStage,
        })
    ) {
        draft.unoCallerId = player.id;
    } else {
        return "cannotCallUno";
    }

    events.push({ playerId: player.id, type: "unoCalled" });

    return undefined;
};

const catchUno = (
    draft: GameState,
    catcher: PlayerState,
    targetId: string,
    events: GameEvent[]
): ActionErrorCode | undefined => {
    const target = draft.players.find(({ id }) => id === targetId);

    if (
        target === undefined ||
        target === catcher ||
        draft.unoTargetId !== targetId
    ) {
        return "cannotCatch";
    }

    draft.unoTargetId = undefined;
    events.push({
        catcherId: catcher.id,
        playerId: targetId,
        type: "unoCaught",
    });
    drawCards(draft, target, CAUGHT_CARD_COUNT, "caught", events);

    return undefined;
};

const drawForTurn = (
    draft: GameState,
    player: PlayerState,
    events: GameEvent[]
): ActionErrorCode | undefined => {
    if (draft.turnStage !== "play") {
        return "wrongTurnStage";
    }

    draft.unoCallerId = undefined;
    draft.unoTargetId = undefined;

    const card = first(drawCards(draft, player, 1, "turn", events));

    if (card !== undefined && isPlayable(card, player.hand, tableOf(draft))) {
        draft.drawnCardId = card.id;
        draft.turnStage = "drawn";
    } else {
        // Nothing left to draw or nothing to do with it, so the turn is over
        advanceTurn(draft);
    }

    return undefined;
};

const pass = (
    draft: GameState,
    player: PlayerState,
    events: GameEvent[]
): ActionErrorCode | undefined => {
    if (draft.turnStage !== "drawn") {
        return "wrongTurnStage";
    }

    events.push({ playerId: player.id, type: "passed" });
    advanceTurn(draft);

    return undefined;
};

const playCard = (
    draft: GameState,
    player: PlayerState,
    action: PlayAction,
    events: GameEvent[]
): ActionErrorCode | undefined => {
    const card = player.hand.find(({ id }) => id === action.cardId);

    if (card === undefined) {
        return "cardNotInHand";
    }

    if (draft.turnStage === "drawn" && card.id !== draft.drawnCardId) {
        return "mustPlayDrawnCard";
    }

    if (!isPlayable(card, player.hand, tableOf(draft))) {
        return "cardNotPlayable";
    }

    if (isWild(card) && action.color === undefined) {
        return "colorRequired";
    }

    const calledUno = draft.unoCallerId === player.id;

    player.hand = player.hand.filter(({ id }) => id !== card.id);
    draft.discard.push(card);
    draft.currentColor = card.color ?? action.color;
    draft.unoTargetId =
        player.hand.length === 1 && !calledUno ? player.id : undefined;
    events.push({
        card,
        color: draft.currentColor,
        playerId: player.id,
        type: "cardPlayed",
    });

    if (isEmpty(player.hand)) {
        // Cards the last play makes someone draw still count
        advanceTurn(draft);
        hitCurrentPlayer(draft, card, events);
        endRound(draft, player, events);

        return undefined;
    }

    if (reversesDirection(draft, card)) {
        reverseDirection(draft, events);
    }

    advanceTurn(draft);
    hitCurrentPlayer(draft, card, events);

    return undefined;
};

// Out of time: draw a card if they haven't, and keep it.
const playTimeout = (
    draft: GameState,
    player: PlayerState,
    events: GameEvent[]
): ActionErrorCode | undefined => {
    events.push({ playerId: player.id, type: "turnTimedOut" });

    if (draft.turnStage === "play") {
        const error = drawForTurn(draft, player, events);

        if (error !== undefined) {
            return error;
        }
    }

    if (draft.turnStage === "drawn") {
        advanceTurn(draft);
    }

    return undefined;
};

const fail = (error: ActionErrorCode): ActionFailure => ({ error, ok: false });

export { applyAction, startNextRound };
