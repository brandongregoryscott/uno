import { isEmpty, last } from "lodash-es";
import type { Card } from "./card";
import type {
    DrawReason,
    GameEvent,
    GameState,
    PlayerState,
} from "./game-state";
import { shuffle } from "./shuffle";

// Draws as many cards as it can. With nearly every card in someone's hand, that
// can be fewer than asked for.
const drawCards = (
    draft: GameState,
    player: PlayerState,
    count: number,
    reason: DrawReason,
    events: GameEvent[]
): Card[] => {
    const drawn: Card[] = [];

    const flush = (cards: Card[]) => {
        if (!isEmpty(cards)) {
            events.push({
                cards,
                count: cards.length,
                playerId: player.id,
                reason,
                type: "cardsDrawn",
            });
        }
    };

    let pending: Card[] = [];

    while (drawn.length < count) {
        if (isEmpty(draft.deck)) {
            flush(pending);
            pending = [];
            reshuffleDiscardPile(draft, events);
        }

        const card = draft.deck.shift();

        if (card === undefined) {
            break;
        }

        drawn.push(card);
        pending.push(card);
        player.hand.push(card);
    }

    flush(pending);

    return drawn;
};

const reshuffleDiscardPile = (draft: GameState, events: GameEvent[]) => {
    const top = last(draft.discard);

    if (top === undefined || draft.discard.length === 1) {
        return;
    }

    const shuffled = shuffle(draft.discard.slice(0, -1), draft.rngState);

    draft.rngState = shuffled.rngState;
    draft.deck = shuffled.items;
    draft.discard = [top];
    events.push({ deckSize: draft.deck.length, type: "deckReshuffled" });
};

export { drawCards };
