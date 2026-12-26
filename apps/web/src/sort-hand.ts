import type { Card } from "@uno/engine";
import { createDeck } from "@uno/engine";
import { sortBy } from "lodash-es";

// The deck is made in order: by color, then by value, with wilds last.
const DECK_ORDER = new Map(createDeck().map(({ id }, index) => [id, index]));

const sortHand = (hand: readonly Card[]): Card[] => sortBy(hand, cardOrder);

const cardOrder = (card: Card): number => DECK_ORDER.get(card.id) ?? 0;

export { cardOrder, sortHand };
