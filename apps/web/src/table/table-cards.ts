import type { Card } from "@uno/engine";
import type { gsap } from "gsap";
import { sortBy } from "lodash-es";
import { Container } from "pixi.js";
import type { CardTextures } from "./card-textures";
import type { Point, SeatLayout, TableLayout } from "./table-layout";
import { cardOrder } from "../sort-hand";
import { CardSprite } from "./card-sprite";
import { destroyChildren } from "./destroy-children";
import { makeButton } from "./make-button";
import { MOVE_SECONDS } from "./move-seconds";
import { SELECT_RAISE, slotPosition } from "./table-layout";

const DRAW_STAGGER_SECONDS = 0.1;

// The cards on the table, and where each one belongs.
class TableCards {
    readonly #onHandCardTap: (cardId: string) => void;

    readonly #textures: CardTextures;

    readonly hands = new Map<string, CardSprite[]>();

    readonly layer = new Container();

    discardTop?: CardSprite;

    layout?: TableLayout;

    // Left out when it isn't the viewer's turn
    playableIds?: ReadonlySet<string>;

    selectedCardId?: string;

    viewerId?: string;

    constructor(
        textures: CardTextures,
        onHandCardTap: (cardId: string) => void
    ) {
        this.#textures = textures;
        this.#onHandCardTap = onHandCardTap;
    }

    // Adds cards from the deck to a hand, one after another, while the cards
    // already there make room. Returns when the last one lands.
    addToHand(
        timeline: gsap.core.Timeline,
        playerId: string,
        added: readonly CardSprite[],
        at: number
    ): number {
        const hand = sortBy(
            [...(this.hands.get(playerId) ?? []), ...added],
            "order"
        );

        this.hands.set(playerId, hand);

        // Drawn left to right, so each card overlaps the one before it
        for (const sprite of hand) {
            this.layer.addChild(sprite);
        }

        this.arrangeHand(
            timeline,
            playerId,
            at,
            (sprite) =>
                Math.max(added.indexOf(sprite), 0) * DRAW_STAGGER_SECONDS
        );

        added.forEach((sprite, index) => {
            const start = at + index * DRAW_STAGGER_SECONDS;

            timeline.set(sprite, { visible: true }, start);
        });

        return at + (added.length - 1) * DRAW_STAGGER_SECONDS + MOVE_SECONDS;
    }

    arrangeHand(
        timeline: gsap.core.Timeline,
        playerId: string,
        at: number,
        delayOf: (sprite: CardSprite) => number = () => 0
    ) {
        const seat = this.layout?.seats.get(playerId);
        const hand = this.hands.get(playerId) ?? [];

        if (seat === undefined) {
            return;
        }

        hand.forEach((sprite, index) => {
            const target = this.handTarget(seat, sprite, index, hand.length);
            const start = at + delayOf(sprite);

            timeline.to(
                sprite,
                {
                    duration: MOVE_SECONDS,
                    ease: "power2.out",
                    x: target.x,
                    y: target.y,
                },
                start
            );

            timeline.call(
                () => this.settle(sprite, seat),
                undefined,
                start + MOVE_SECONDS
            );
        });
    }

    clear() {
        for (const hand of this.hands.values()) {
            for (const sprite of hand) {
                sprite.destroy();
            }
        }

        this.hands.clear();
        this.discardTop = undefined;
        destroyChildren(this.layer);
    }

    create(card: Card | undefined, ownerId: string): CardSprite {
        const sprite = new CardSprite(this.#textures, card);

        sprite.order = card === undefined ? 0 : cardOrder(card);

        if (ownerId === this.viewerId) {
            this.makeTappable(sprite);
        }

        this.layer.addChild(sprite);

        return sprite;
    }

    createPileCard(card: Card | undefined): CardSprite {
        const sprite = new CardSprite(this.#textures, card);
        const { layout } = this;

        if (layout !== undefined) {
            sprite.position.set(layout.discard.x, layout.discard.y);
        }

        this.layer.addChild(sprite);

        return sprite;
    }

    handTarget(
        seat: SeatLayout,
        sprite: CardSprite,
        index: number,
        count: number
    ): Point {
        const slot = slotPosition(seat, index, count);
        const raised =
            seat.isViewer &&
            sprite.card !== undefined &&
            sprite.card.id === this.selectedCardId;

        return { x: slot.x, y: slot.y - (raised ? SELECT_RAISE : 0) };
    }

    makeTappable(sprite: CardSprite) {
        sprite.removeAllListeners("pointertap");

        makeButton(sprite, () => {
            if (sprite.card !== undefined) {
                this.#onHandCardTap(sprite.card.id);
            }
        });
    }

    moveToDeck(sprite: CardSprite) {
        const { layout } = this;

        if (layout !== undefined) {
            sprite.position.set(layout.deck.x, layout.deck.y);
        }
    }

    placeHand(playerId: string) {
        const seat = this.layout?.seats.get(playerId);
        const hand = this.hands.get(playerId) ?? [];

        if (seat === undefined) {
            return;
        }

        hand.forEach((sprite, index) => {
            const target = this.handTarget(seat, sprite, index, hand.length);

            sprite.position.set(target.x, target.y);
            this.settle(sprite, seat);
        });
    }

    // A card at rest: small in an opponent's window, or hidden if the window is
    // too small to show cards.
    settle(sprite: CardSprite, seat: SeatLayout) {
        const cardId = sprite.card?.id;

        sprite.visible = seat.showCards;

        if (!seat.isViewer) {
            sprite.setLook("small");
        } else if (cardId === undefined) {
            sprite.setLook("large");
        } else if (cardId === this.selectedCardId) {
            sprite.setLook("selected");
        } else {
            sprite.setLook(
                this.playableIds?.has(cardId) === false ? "dimmed" : "large"
            );
        }
    }
}

export { TableCards };
