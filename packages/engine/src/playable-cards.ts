import { last, isEmpty } from "lodash-es";
import type { Card, Color } from "./card";
import type { TurnStage } from "./game-state";
import { isWild } from "./card";

type Turn = {
    drawnCardId?: string;
    hand: readonly Card[];
    turnStage: TurnStage;
} & Table;

type Table = {
    // Left out when the round opened with a wild and any color goes
    currentColor?: Color;
    discardTop?: Card;
};

type TableOfState = {
    currentColor?: Color;
    discard: readonly Card[];
};

// After drawing, only the drawn card can still be played.
const playableCards = (turn: Turn): Card[] => {
    const { drawnCardId, hand, turnStage } = turn;

    return hand.filter(
        (card) =>
            (turnStage === "play" || card.id === drawnCardId) &&
            isPlayable(card, hand, turn)
    );
};

const isPlayable = (
    card: Card,
    hand: readonly Card[],
    table: Table
): boolean => {
    const { currentColor, discardTop } = table;

    if (card.value === "wildDrawFour") {
        return (
            currentColor === undefined ||
            hand.every((other) => other.color !== currentColor)
        );
    }

    return (
        isWild(card) ||
        currentColor === undefined ||
        card.color === currentColor ||
        card.value === discardTop?.value
    );
};

// Going down to one card needs a call, so it can be made with two in hand.
const canCallUnoEarly = (turn: Turn): boolean =>
    turn.hand.length === 2 && !isEmpty(playableCards(turn));

const tableOf = (state: TableOfState): Table => ({
    currentColor: state.currentColor,
    discardTop: last(state.discard),
});

export type { Turn };
export { canCallUnoEarly, isPlayable, playableCards, tableOf };
