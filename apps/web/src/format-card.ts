import type { Card, CardValue } from "@uno/engine";
import { COLOR_NAMES } from "./color-values";

const VALUE_NAMES: Partial<Record<CardValue, string>> = {
    drawTwo: "+2",
    wild: "Wild",
    wildDrawFour: "Wild +4",
};

const formatCard = (card: Card): string => {
    const value = VALUE_NAMES[card.value] ?? card.value;

    return card.color === undefined
        ? value
        : `${COLOR_NAMES[card.color]} ${value}`;
};

export { formatCard };
