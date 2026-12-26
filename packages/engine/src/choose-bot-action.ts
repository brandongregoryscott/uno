import { countBy, isEmpty, maxBy } from "lodash-es";
import type { Card, Color } from "./card";
import type { GameAction, PlayAction } from "./game-state";
import type { GameView } from "./game-view";
import { cardPoints, COLORS, isWild } from "./card";
import { nextPlayerIndex } from "./current-player";
import { canCallUnoEarly, playableCards } from "./playable-cards";

type BotOptions = {
    // Plays on without calling Uno, so there's someone to catch
    forgetsUno?: boolean;
};

// Below every other card, so wilds are kept for when nothing else fits.
const WILD_PRIORITY = -1;

const WILD_DRAW_FOUR_PRIORITY = -2;

// Above every other card, to stop a player who's about to go out.
const BLOCK_PRIORITY = 100;

const NEARLY_OUT_HAND_SIZE = 2;

const chooseBotAction = (
    view: GameView,
    options: BotOptions = {}
): GameAction | undefined => {
    if (view.phase !== "playing") {
        return undefined;
    }

    if (view.unoTargetId !== undefined && view.unoTargetId !== view.viewerId) {
        return { playerId: view.unoTargetId, type: "catchUno" };
    }

    if (view.currentPlayerId !== view.viewerId) {
        return undefined;
    }

    const playable = playableCards(view);

    if (isEmpty(playable)) {
        return { type: view.turnStage === "drawn" ? "pass" : "draw" };
    }

    if (
        options.forgetsUno !== true &&
        view.unoCallerId !== view.viewerId &&
        canCallUnoEarly(view)
    ) {
        return { type: "callUno" };
    }

    const blocking = nextHandSize(view) <= NEARLY_OUT_HAND_SIZE;
    const card = maxBy(playable, (candidate) => priority(candidate, blocking));

    return card === undefined ? undefined : playAction(card, view.hand);
};

const playAction = (card: Card, hand: readonly Card[]): PlayAction => ({
    cardId: card.id,
    color: isWild(card)
        ? favoriteColor(hand.filter(({ id }) => id !== card.id))
        : undefined,
    type: "play",
});

const favoriteColor = (hand: readonly Card[]): Color => {
    const counts = countBy(hand, (card) => card.color);

    return maxBy(COLORS, (color) => counts[color] ?? 0) ?? "red";
};

const nextHandSize = (view: GameView): number =>
    view.players[
        nextPlayerIndex({
            ...view,
            currentPlayerIndex: view.players.findIndex(
                ({ id }) => id === view.currentPlayerId
            ),
        })
    ]?.handSize ?? 0;

const priority = (card: Card, blocking: boolean): number => {
    const blocks =
        card.value === "drawTwo" ||
        card.value === "skip" ||
        card.value === "wildDrawFour";

    if (blocking && blocks) {
        return BLOCK_PRIORITY;
    }

    if (card.value === "wildDrawFour") {
        return WILD_DRAW_FOUR_PRIORITY;
    }

    return isWild(card) ? WILD_PRIORITY : cardPoints(card);
};

export { chooseBotAction };
