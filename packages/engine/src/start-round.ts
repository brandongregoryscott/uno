import type { Card } from "./card";
import type { GameEvent, GameState } from "./game-state";
import { createDeck } from "./card";
import { nextPlayerIndex, playerAt } from "./current-player";
import {
    hitCurrentPlayer,
    reverseDirection,
    reversesDirection,
} from "./hit-current-player";
import { shuffle } from "./shuffle";

const HAND_SIZE = 7;

const startRound = (draft: GameState): GameEvent[] => {
    const shuffled = shuffle(createDeck(), draft.rngState);
    const deck = shuffled.items;
    const hands: Record<string, Card[]> = {};

    draft.currentPlayerIndex = draft.dealerIndex;
    draft.direction = 1;
    draft.drawnCardId = undefined;
    draft.lastRoundResult = undefined;
    draft.phase = "playing";
    draft.rngState = shuffled.rngState;
    draft.round += 1;
    draft.turn += 1;
    draft.turnStage = "play";
    draft.unoCallerId = undefined;
    draft.unoTargetId = undefined;

    for (const player of draft.players) {
        player.hand = deck.splice(0, HAND_SIZE);
        hands[player.id] = [...player.hand];
    }

    const discardTop = takeFirstDiscard(deck);

    draft.currentColor = discardTop.color;
    draft.deck = deck;
    draft.discard = [discardTop];

    const events: GameEvent[] = [
        {
            dealerId: playerAt(draft, draft.dealerIndex).id,
            discardTop,
            hands,
            round: draft.round,
            type: "roundStarted",
        },
    ];

    // The first card acts as if the dealer had played it, except that a reverse
    // lets the dealer go first
    if (reversesDirection(draft, discardTop)) {
        reverseDirection(draft, events);
    } else {
        draft.currentPlayerIndex = nextPlayerIndex(draft);
        hitCurrentPlayer(draft, discardTop, events);
    }

    return events;
};

// A round can't open with a wild draw four, so those stay in the deck.
const takeFirstDiscard = (deck: Card[]): Card => {
    const index = deck.findIndex((card) => card.value !== "wildDrawFour");
    const [card] = deck.splice(index, 1);

    if (card === undefined) {
        throw new Error("The deck has no card to start with");
    }

    return card;
};

export { HAND_SIZE, startRound };
