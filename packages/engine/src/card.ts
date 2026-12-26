type Card = {
    // Left out for wild cards
    color?: Color;
    id: string;
    value: CardValue;
};

type Color = "blue" | "green" | "red" | "yellow";

type ColoredValue =
    | "0"
    | "1"
    | "2"
    | "3"
    | "4"
    | "5"
    | "6"
    | "7"
    | "8"
    | "9"
    | "drawTwo"
    | "reverse"
    | "skip";

type WildValue = "wild" | "wildDrawFour";

type CardValue = ColoredValue | WildValue;

const COLORS: readonly Color[] = ["red", "yellow", "green", "blue"];

const COLORED_VALUES: readonly ColoredValue[] = [
    "0",
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8",
    "9",
    "skip",
    "reverse",
    "drawTwo",
];

const WILD_VALUES: readonly WildValue[] = ["wild", "wildDrawFour"];

const ACTION_POINTS = 20;

const WILD_POINTS = 50;

const WILD_CODE = "W";

const COLOR_CODES: Record<Color, string> = {
    blue: "B",
    green: "G",
    red: "R",
    yellow: "Y",
};

const VALUE_CODES: Record<CardValue, string> = {
    "0": "0",
    "1": "1",
    "2": "2",
    "3": "3",
    "4": "4",
    "5": "5",
    "6": "6",
    "7": "7",
    "8": "8",
    "9": "9",
    drawTwo: "D",
    reverse: "R",
    skip: "S",
    wild: "W",
    wildDrawFour: "F",
};

// Tells apart cards that look the same
const COPY_CODES = ["a", "b", "c", "d"] as const;

// 108 cards: one 0 and two of everything else in each color, and four of each
// wild.
const createDeck = (): Card[] => [
    ...COLORS.flatMap((color) =>
        COLORED_VALUES.flatMap((value) =>
            COPY_CODES.slice(0, value === "0" ? 1 : 2).map((copy) =>
                createCard(value, copy, color)
            )
        )
    ),
    ...WILD_VALUES.flatMap((value) =>
        COPY_CODES.map((copy) => createCard(value, copy))
    ),
];

const cardPoints = (card: Card): number => {
    if (isWild(card)) {
        return WILD_POINTS;
    }

    return card.value === "drawTwo" ||
        card.value === "reverse" ||
        card.value === "skip"
        ? ACTION_POINTS
        : Number(card.value);
};

const isWild = (card: Card): boolean => card.color === undefined;

const createCard = (value: CardValue, copy: string, color?: Color): Card => ({
    color,
    id: `${color === undefined ? WILD_CODE : COLOR_CODES[color]}${VALUE_CODES[value]}${copy}`,
    value,
});

export type { Card, CardValue, Color };
export { ACTION_POINTS, cardPoints, COLORS, createDeck, isWild, WILD_POINTS };
