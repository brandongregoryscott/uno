import type { Card } from "./card";
import type { GameEvent, GameState } from "./game-state";
import { advanceTurn } from "./advance-turn";
import { currentPlayer } from "./current-player";
import { drawCards } from "./draw-cards";

const DRAW_TWO_COUNT = 2;

const WILD_DRAW_FOUR_COUNT = 4;

// What a card does to the player whose turn it now is. Drawing cards costs them
// the turn too.
const hitCurrentPlayer = (
    draft: GameState,
    card: Card,
    events: GameEvent[]
) => {
    const player = currentPlayer(draft);

    if (card.value === "drawTwo") {
        drawCards(draft, player, DRAW_TWO_COUNT, "drawTwo", events);
    } else if (card.value === "wildDrawFour") {
        drawCards(draft, player, WILD_DRAW_FOUR_COUNT, "wildDrawFour", events);
    } else if (skipsNextPlayer(draft, card)) {
        events.push({ playerId: player.id, type: "turnSkipped" });
    } else {
        return;
    }

    advanceTurn(draft);
};

const reverseDirection = (draft: GameState, events: GameEvent[]) => {
    draft.direction = draft.direction === 1 ? -1 : 1;
    events.push({ direction: draft.direction, type: "directionReversed" });
};

const reversesDirection = (state: GameState, card: Card): boolean =>
    card.value === "reverse" && state.players.length > 2;

// With two players, a reverse works like a skip.
const skipsNextPlayer = (state: GameState, card: Card): boolean =>
    card.value === "skip" ||
    (card.value === "reverse" && state.players.length === 2);

export { hitCurrentPlayer, reverseDirection, reversesDirection };
