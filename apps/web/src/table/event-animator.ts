import type { EventView, GameView } from "@uno/engine";
import type { gsap } from "gsap";
import type { Container } from "pixi.js";
import { HAND_SIZE } from "@uno/engine";
import { isEmpty, range } from "lodash-es";
import type { CardSprite } from "./card-sprite";
import type { TableCards } from "./table-cards";
import type { Point } from "./table-layout";
import { COLOR_NAMES } from "../color-values";
import { cardOrder, sortHand } from "../sort-hand";
import { addPopup } from "./add-popup";
import { MOVE_SECONDS } from "./move-seconds";

type EventOf<Type extends EventView["type"]> = Extract<
    EventView,
    { type: Type }
>;

const DEAL_SECONDS = 0.2;

const DEAL_STAGGER_SECONDS = 0.035;

const FLIP_STAGGER_SECONDS = 0.05;

const SHAKE_SECONDS = 0.3;

const UNO_SOUND_URL = "/uno.wav";

// Adds the animation for each game event to a timeline.
class EventAnimator {
    readonly #cards: TableCards;

    readonly #deckStack: Container;

    readonly #effectLayer: Container;

    constructor(
        cards: TableCards,
        deckStack: Container,
        effectLayer: Container
    ) {
        this.#cards = cards;
        this.#deckStack = deckStack;
        this.#effectLayer = effectLayer;
    }

    // Returns when the next event can start. Labels stay up past that, so they
    // don't hold up the cards.
    animate(
        timeline: gsap.core.Timeline,
        event: EventView,
        game: GameView,
        at: number
    ): number {
        switch (event.type) {
            case "cardPlayed":
                return this.#animateCardPlayed(timeline, event, at);
            case "cardsDrawn":
                return this.#animateCardsDrawn(timeline, event, at);

            case "deckReshuffled":
                shake(timeline, this.#deckStack, at);
                this.#popup(
                    timeline,
                    "Reshuffled",
                    this.#cards.layout?.deck,
                    at
                );

                return at + SHAKE_SECONDS;

            case "directionReversed":
                this.#popup(timeline, "Reverse!", this.#tableCenter(), at);

                return at;
            case "gameEnded":
            case "passed":
                return at;

            case "roundEnded":
                this.#popup(
                    timeline,
                    `+${event.result.points}`,
                    this.#seatCenter(event.result.winnerId),
                    at
                );

                return at;

            case "roundStarted":
                return this.#animateRoundStarted(timeline, event, game, at);

            case "turnSkipped":
                this.#popup(
                    timeline,
                    "Skipped!",
                    this.#seatCenter(event.playerId),
                    at
                );

                return at;

            case "turnTimedOut":
                this.#popup(
                    timeline,
                    "Time's up!",
                    this.#seatCenter(event.playerId),
                    at
                );

                return at;

            case "unoCalled": {
                const hand = this.#cards.hands.get(event.playerId) ?? [];

                shake(timeline, hand, at);
                this.#popup(
                    timeline,
                    "Uno!",
                    this.#seatCenter(event.playerId),
                    at
                );
                timeline.call(playSound, [UNO_SOUND_URL], at);

                return at + SHAKE_SECONDS;
            }

            case "unoCaught":
                this.#popup(
                    timeline,
                    "Caught!",
                    this.#seatCenter(event.playerId),
                    at
                );

                return at + SHAKE_SECONDS;
        }
    }

    #animateCardPlayed(
        timeline: gsap.core.Timeline,
        event: EventOf<"cardPlayed">,
        at: number
    ): number {
        const { card, color, playerId } = event;
        const hand = this.#cards.hands.get(playerId);
        const { layout } = this.#cards;

        if (hand === undefined || layout === undefined) {
            return at;
        }

        const matchIndex = hand.findIndex(
            (sprite) => sprite.card?.id === card.id
        );
        const [sprite] = hand.splice(
            matchIndex === -1
                ? Math.floor(Math.random() * hand.length)
                : matchIndex,
            1
        );

        if (sprite === undefined) {
            return at;
        }

        makeInert(sprite);
        this.#cards.layer.addChild(sprite);

        const previousTop = this.#cards.discardTop;

        this.#cards.discardTop = sprite;

        timeline.call(() => lift(sprite), undefined, at);

        timeline.to(
            sprite,
            {
                duration: MOVE_SECONDS,
                ease: "power2.out",
                x: layout.discard.x,
                y: layout.discard.y,
            },
            at
        );

        if (matchIndex === -1) {
            timeline.add(sprite.flip(card), at + MOVE_SECONDS * 0.3);
        }

        this.#cards.arrangeHand(timeline, playerId, at + 0.05);

        const landed = at + MOVE_SECONDS;

        if (previousTop !== undefined) {
            timeline.call(() => previousTop.destroy(), undefined, landed);
        }

        if (card.color === undefined && color !== undefined) {
            this.#popup(
                timeline,
                `${COLOR_NAMES[color]}!`,
                layout.discard,
                landed
            );
        }

        return landed;
    }

    #animateCardsDrawn(
        timeline: gsap.core.Timeline,
        event: EventOf<"cardsDrawn">,
        at: number
    ): number {
        const { cards, count, playerId, reason } = event;
        const seat = this.#cards.layout?.seats.get(playerId);

        if (seat === undefined) {
            return at;
        }

        const sprites = range(count).map((index) => {
            const sprite = this.#cards.create(undefined, playerId);
            const card = cards?.[index];

            sprite.order = card === undefined ? 0 : cardOrder(card);
            this.#cards.moveToDeck(sprite);
            this.#cards.settle(sprite, seat);
            sprite.visible = false;

            return sprite;
        });
        const landed = this.#cards.addToHand(timeline, playerId, sprites, at);

        cards?.forEach((card, index) => {
            const sprite = sprites[index];

            if (sprite !== undefined) {
                timeline.add(
                    sprite.flip(card),
                    at + MOVE_SECONDS * 0.5 + index * FLIP_STAGGER_SECONDS
                );
            }
        });

        if (reason !== "turn") {
            this.#popup(timeline, `+${count}`, seat.center, landed);
        }

        return landed;
    }

    #animateRoundStarted(
        timeline: gsap.core.Timeline,
        event: EventOf<"roundStarted">,
        game: GameView,
        startAt: number
    ): number {
        const { layout, viewerId = "" } = this.#cards;

        if (layout === undefined) {
            return startAt;
        }

        const start = this.#clearTable(timeline, startAt);
        const dealerIndex = game.players.findIndex(
            (player) => player.id === event.dealerId
        );
        const order = [
            ...game.players.slice(dealerIndex + 1),
            ...game.players.slice(0, dealerIndex + 1),
        ].map((player) => player.id);

        for (const playerId of order) {
            this.#cards.hands.set(playerId, []);
        }

        let dealt = 0;

        for (const slot of range(HAND_SIZE)) {
            for (const playerId of order) {
                const seat = layout.seats.get(playerId);

                if (seat === undefined) {
                    continue;
                }

                const sprite = this.#cards.create(undefined, playerId);

                this.#cards.moveToDeck(sprite);
                this.#cards.settle(sprite, seat);
                sprite.visible = false;
                this.#cards.hands.get(playerId)?.push(sprite);

                const target = this.#cards.handTarget(
                    seat,
                    sprite,
                    slot,
                    HAND_SIZE
                );
                const at = start + dealt * DEAL_STAGGER_SECONDS;

                dealt += 1;

                timeline.set(sprite, { visible: true }, at);
                timeline.to(
                    sprite,
                    {
                        duration: DEAL_SECONDS,
                        ease: "power2.out",
                        x: target.x,
                        y: target.y,
                    },
                    at
                );

                timeline.call(
                    () => this.#cards.settle(sprite, seat),
                    undefined,
                    at + DEAL_SECONDS
                );
            }
        }

        const flipStart = start + dealt * DEAL_STAGGER_SECONDS + DEAL_SECONDS;
        const viewerHand = this.#cards.hands.get(viewerId) ?? [];

        sortHand(event.hand).forEach((card, index) => {
            const sprite = viewerHand[index];

            if (!(sprite !== undefined)) {
                return;
            }

            sprite.order = cardOrder(card);
            timeline.add(
                sprite.flip(card),
                flipStart + index * FLIP_STAGGER_SECONDS
            );
        });

        const discard = this.#cards.createPileCard(undefined);

        this.#cards.moveToDeck(discard);
        discard.visible = false;
        this.#cards.discardTop = discard;

        const discardAt = flipStart + HAND_SIZE * FLIP_STAGGER_SECONDS;

        timeline.set(discard, { visible: true }, discardAt);
        timeline.to(
            discard,
            {
                duration: MOVE_SECONDS,
                ease: "power2.out",
                x: layout.discard.x,
                y: layout.discard.y,
            },
            discardAt
        );
        timeline.add(
            discard.flip(event.discardTop),
            discardAt + MOVE_SECONDS * 0.4
        );

        return discardAt + MOVE_SECONDS * 1.4;
    }

    // Fades out the last round's cards. Returns when they're gone.
    #clearTable(timeline: gsap.core.Timeline, at: number): number {
        const outgoing = [...this.#cards.hands.values()].flat();

        if (this.#cards.discardTop !== undefined) {
            outgoing.push(this.#cards.discardTop);
        }

        this.#cards.hands.clear();
        this.#cards.discardTop = undefined;

        if (isEmpty(outgoing)) {
            return at;
        }

        const goneAt = at + 0.25;

        timeline.to(outgoing, { alpha: 0, duration: 0.25 }, at);

        timeline.call(
            () => {
                for (const sprite of outgoing) {
                    sprite.destroy();
                }
            },
            undefined,
            goneAt
        );

        return goneAt;
    }

    #popup(
        timeline: gsap.core.Timeline,
        text: string,
        point: Point | undefined,
        at: number
    ) {
        if (point === undefined) {
            return;
        }

        addPopup(timeline, {
            at,
            layer: this.#effectLayer,
            point,
            text,
            unit: this.#cards.layout?.unit ?? 1,
        });
    }

    #seatCenter(playerId: string): Point | undefined {
        return this.#cards.layout?.seats.get(playerId)?.center;
    }

    #tableCenter(): Point | undefined {
        const { layout } = this.#cards;

        return layout === undefined
            ? undefined
            : {
                  x: (layout.deck.x + layout.discard.x) / 2,
                  y: layout.deck.y,
              };
    }
}

const shake = (
    timeline: gsap.core.Timeline,
    target: Container | Container[],
    at: number
) => {
    if (Array.isArray(target) && isEmpty(target)) {
        return;
    }

    timeline.to(
        target,
        { duration: SHAKE_SECONDS / 6, repeat: 5, x: "+=2", yoyo: true },
        at
    );
};

const makeInert = (sprite: CardSprite) => {
    sprite.removeAllListeners("pointertap");
    sprite.eventMode = "passive";
    sprite.cursor = "default";
};

// Full size and visible, for moving across the table.
const lift = (sprite: CardSprite) => {
    sprite.visible = true;
    sprite.setLook("large");
};

const playSound = (url: string) => {
    new Audio(url).play().catch(() => undefined);
};

export { EventAnimator };
