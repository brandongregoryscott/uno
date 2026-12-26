import { isTall, pixelUnit } from "./pixel-unit";

type SeatLayout = {
    // Room for the cards, which overlap to fit
    cardsWidth: number;
    center: Point;
    isViewer: boolean;
    showCards: boolean;
    spacing: number;
    window: Rect;
};

type Screen = {
    density: number;
    height: number;
    insets?: Insets;
    width: number;
};

type Point = {
    x: number;
    y: number;
};

type Rect = {
    height: number;
    width: number;
} & Point;

type Insets = {
    bottom: number;
    left: number;
    right: number;
    top: number;
};

// Everything is in art pixels, except `origin` and `unit`, which convert art
// pixels to CSS pixels. React places the windows and PixiJS places the cards
// from this same layout.
type TableLayout = {
    deck: Point;
    discard: Point;
    height: number;
    origin: Point;
    seats: Map<string, SeatLayout>;
    table: Rect;
    tall: boolean;
    unit: number;
    width: number;
};

type OpponentSeats = {
    bottom: number;
    seats: Map<string, SeatLayout>;
};

const CARD_WIDTH = 36;

const CARD_HEIGHT = 50;

const SELECT_RAISE = 5;

const TITLE_BAR_HEIGHT = 13;

const MENU_BAR_HEIGHT = 16;

const GAP = 3;

const SCREEN_MARGIN = 5;

const MAX_CELL_WIDTH = 110;

const MIN_WIDE_COLUMNS = 3;

const MAX_TALL_COLUMNS = 4;

const SEAT_HEIGHT = 44;

const STACKED_SEAT_HEIGHT = 40;

const MIN_SEAT_WIDTH_WITH_CARDS = 54;

// Seven cards side by side
const MAX_SEAT_CARDS_WIDTH = 53;

// The number of cards, beside them, and the space around both
const SEAT_COUNT_WIDTH = 20;

const SEAT_PADDING = 14;

const SEAT_CARDS_Y = 23;

const SEAT_CARD_SPACING = 7;

const HAND_CARD_SPACING = 40;

const HAND_CARDS_Y = 46;

const HAND_HEIGHT = 88;

const TALL_HAND_HEIGHT = 112;

const HAND_PADDING = 7;

// Leaves room for the buttons to the right of the hand.
const HAND_ACTIONS_WIDTH = 93;

// A big hand splits into two rows rather than cover up the cards' numbers.
const MIN_HAND_CARD_SPACING = 14;

const HAND_ROW_SPACING = 14;

const FIRST_HAND_ROW_RISE = 3;

const MAX_FRAME_WIDTH = 370;

// The deck shows this many cards at most, then one for each card left.
const MAX_DECK_STACK = 5;

// How far each card in the deck sticks out from the one on top of it. Two is the
// least that leaves paper between the edges.
const DECK_STACK_STEP = 2;

// Leaves room for the full stack between the piles.
const PILE_OFFSET = 29;

// Leaves room for the captions under the piles.
const TALL_PILE_RISE = 5;

const SMALL_CARD_WIDTH = 11;

const NO_INSETS: Insets = { bottom: 0, left: 0, right: 0, top: 0 };

const computeLayout = (
    screen: Screen,
    playerIds: readonly string[],
    viewerId: string
): TableLayout => {
    const { density, height, insets = NO_INSETS, width } = screen;
    const innerWidth = width - insets.left - insets.right;
    const innerHeight = height - insets.top - insets.bottom;
    const unit = pixelUnit(innerWidth, innerHeight, density);
    const tall = isTall(innerWidth, innerHeight);
    const columns = Math.floor(innerWidth / unit);
    const rows = Math.floor(innerHeight / unit);
    const opponents = seatingOrder(playerIds, viewerId);
    const { bottom, seats } = opponentSeats(opponents, columns, tall);

    const frameWidth = tall
        ? columns - SCREEN_MARGIN * 2
        : Math.min(columns - SCREEN_MARGIN * 2, MAX_FRAME_WIDTH);
    const frameX = Math.floor((columns - frameWidth) / 2);
    const middle = Math.floor(columns / 2);
    const handHeight = tall ? TALL_HAND_HEIGHT : HAND_HEIGHT;
    const hand = {
        height: handHeight,
        width: frameWidth,
        x: frameX,
        y: rows - handHeight - GAP,
    };
    const table = {
        height: hand.y - GAP - 1 - bottom,
        width: frameWidth,
        x: frameX,
        y: bottom,
    };
    const pileY =
        table.y +
        TITLE_BAR_HEIGHT +
        Math.floor((table.height - TITLE_BAR_HEIGHT) / 2) -
        (tall ? TALL_PILE_RISE : 0);

    const cardsWidth =
        frameWidth - HAND_PADDING * 2 - (tall ? 0 : HAND_ACTIONS_WIDTH);

    seats.set(viewerId, {
        cardsWidth,
        center: {
            x: hand.x + HAND_PADDING + Math.floor(cardsWidth / 2),
            y: hand.y + HAND_CARDS_Y,
        },
        isViewer: true,
        showCards: true,
        spacing: HAND_CARD_SPACING,
        window: hand,
    });

    return {
        deck: { x: middle - PILE_OFFSET, y: pileY },
        discard: { x: middle + PILE_OFFSET, y: pileY },
        height: rows,
        origin: { x: insets.left, y: insets.top },
        seats,
        table,
        tall,
        unit,
        width: columns,
    };
};

const deckStackCount = (deckSize: number) => Math.min(deckSize, MAX_DECK_STACK);

// How far the deck sticks out to the right of its top card.
const deckStackWidth = (deckSize: number) =>
    Math.max(deckStackCount(deckSize) - 1, 0) * DECK_STACK_STEP;

const slotPosition = (
    seat: SeatLayout,
    index: number,
    count: number
): Point => {
    const { cardsWidth, center, isViewer, spacing } = seat;
    const room = cardsWidth - (isViewer ? CARD_WIDTH : SMALL_CARD_WIDTH);
    const split = isViewer && (count - 1) * MIN_HAND_CARD_SPACING > room;
    const perRow = split ? Math.ceil(count / 2) : count;
    const row = Math.floor(index / perRow);
    const inRow = row === 0 ? perRow : count - perRow;
    const step = Math.min(spacing, room / Math.max(perRow - 1, 1));
    const offset = ((index % perRow) - (inRow - 1) / 2) * step;

    return {
        x: Math.round(center.x + offset),
        y:
            center.y +
            (split ? row * HAND_ROW_SPACING - FIRST_HAND_ROW_RISE : 0),
    };
};

// One row of windows under the menu bar, or two on phones with many opponents.
const opponentSeats = (
    opponents: string[],
    columns: number,
    tall: boolean
): OpponentSeats => {
    const count = opponents.length;
    const stacked = tall && count > MAX_TALL_COLUMNS;
    const perRow = stacked ? Math.ceil(count / 2) : count;
    const rows = stacked ? 2 : 1;
    const cell = Math.min(
        MAX_CELL_WIDTH,
        Math.floor(
            (columns - 4) / Math.max(perRow, tall ? 1 : MIN_WIDE_COLUMNS)
        )
    );
    const height = stacked ? STACKED_SEAT_HEIGHT : SEAT_HEIGHT;
    const width = cell - SCREEN_MARGIN;
    const showCards = !stacked && width >= MIN_SEAT_WIDTH_WITH_CARDS;
    const cardsWidth = Math.min(
        MAX_SEAT_CARDS_WIDTH,
        width - SEAT_COUNT_WIDTH - SEAT_PADDING
    );
    const cardsX = Math.floor((width - SEAT_COUNT_WIDTH) / 2);
    const seats = new Map<string, SeatLayout>();

    opponents.forEach((playerId, index) => {
        const row = Math.floor(index / perRow);
        const inRow = row === 0 ? perRow : count - perRow;
        const window = {
            height,
            width,
            x:
                Math.floor((columns - cell * inRow) / 2) +
                (index % perRow) * cell +
                Math.floor(SCREEN_MARGIN / 2),
            y: MENU_BAR_HEIGHT + row * (height + GAP),
        };

        seats.set(playerId, {
            cardsWidth,
            center: {
                x: window.x + cardsX,
                y: window.y + SEAT_CARDS_Y,
            },
            isViewer: false,
            showCards,
            spacing: SEAT_CARD_SPACING,
            window,
        });
    });

    return {
        bottom: MENU_BAR_HEIGHT + rows * (height + GAP) + (tall ? 3 : 2),
        seats,
    };
};

const seatingOrder = (playerIds: readonly string[], viewerId: string) => {
    const viewerIndex = playerIds.indexOf(viewerId);

    return viewerIndex === -1
        ? [...playerIds]
        : [
              ...playerIds.slice(viewerIndex + 1),
              ...playerIds.slice(0, viewerIndex),
          ];
};

export type { Insets, Point, Rect, SeatLayout, TableLayout };
export {
    CARD_HEIGHT,
    CARD_WIDTH,
    computeLayout,
    DECK_STACK_STEP,
    deckStackCount,
    deckStackWidth,
    MAX_DECK_STACK,
    SELECT_RAISE,
    slotPosition,
};
