import type { EventView } from "@uno/engine";
import type { RoomView } from "@uno/protocol";
import type { Application } from "pixi.js";
import { gsap } from "gsap";
import { Container, Graphics, Rectangle } from "pixi.js";
import { getControls } from "../get-controls";
import { sortHand } from "../sort-hand";
import { CardSprite } from "./card-sprite";
import { CardTextures, INK, PAPER } from "./card-textures";
import { destroyChildren } from "./destroy-children";
import { EventAnimator } from "./event-animator";
import { makeButton } from "./make-button";
import { readSafeArea } from "./read-safe-area";
import { TableCards } from "./table-cards";
import {
    CARD_HEIGHT,
    CARD_WIDTH,
    computeLayout,
    DECK_STACK_STEP,
    deckStackCount,
    deckStackWidth,
    MAX_DECK_STACK,
} from "./table-layout";

type TableHandlers = {
    onDeckTap: () => void;
    onDiscardTap: () => void;
    onHandCardTap: (cardId: string) => void;
};

class TableScene {
    readonly #animator: EventAnimator;

    readonly #app: Application;

    readonly #cards: TableCards;

    readonly #deckSlot = new Graphics();

    readonly #deckStack = new Container();

    readonly #discardSlot = new Graphics();

    readonly #effectLayer = new Container();

    readonly #handlers: TableHandlers;

    readonly #textures: CardTextures;

    readonly table = new Container();

    #resolvePlay?: () => void;

    #room?: RoomView;

    #timeline?: gsap.core.Timeline;

    constructor(app: Application, handlers: TableHandlers) {
        this.#app = app;
        this.#handlers = handlers;
        this.#textures = new CardTextures(app.renderer);
        this.#cards = new TableCards(this.#textures, handlers.onHandCardTap);
        this.#animator = new EventAnimator(
            this.#cards,
            this.#deckStack,
            this.#effectLayer
        );

        // Bottom card first, so the top card is drawn last and sits on the slot.
        for (let depth = MAX_DECK_STACK - 1; depth >= 0; depth--) {
            const sprite = new CardSprite(this.#textures);

            sprite.position.set(depth * DECK_STACK_STEP, 0);
            this.#deckStack.addChild(sprite);
        }

        makeButton(this.#deckSlot, () => this.#handlers.onDeckTap());

        makeButton(this.#discardSlot, () => this.#handlers.onDiscardTap());

        this.table.addChild(
            this.#deckSlot,
            this.#discardSlot,
            this.#deckStack,
            this.#cards.layer,
            this.#effectLayer
        );
        app.stage.addChild(this.table);
        drawSlot(this.#deckSlot);
        drawSlot(this.#discardSlot);
        this.#setPilesVisible(false);
    }

    destroy() {
        this.#stop();
        this.table.destroy({ children: true });
        this.#textures.destroy();
    }

    finish() {
        this.#timeline?.progress(1, false);
    }

    play(events: EventView[], room: RoomView): Promise<void> {
        this.#stop();

        const { game } = room;

        if (game === undefined) {
            return Promise.resolve();
        }

        this.#prepare(room);

        // Nothing is dimmed again until it's clear whose turn it is
        this.#cards.playableIds = undefined;

        const timeline = gsap.timeline({ paused: true });
        let at = 0;

        for (const event of events) {
            at = this.#animator.animate(timeline, event, game, at);
        }

        timeline.to({}, { duration: 0.05 });
        this.#timeline = timeline;

        return new Promise((resolve) => {
            this.#resolvePlay = resolve;

            timeline.eventCallback("onComplete", () => this.#finishPlay());

            if (document.hidden) {
                this.finish();
            } else {
                timeline.play();
            }
        });
    }

    resize() {
        if (this.#timeline === undefined) {
            this.sync(this.#room);
        }
    }

    select(cardId: string | undefined) {
        this.#cards.selectedCardId = cardId;

        const viewerId = this.#room?.viewerId;

        if (this.#timeline !== undefined || viewerId === undefined) {
            return;
        }

        const seat = this.#cards.layout?.seats.get(viewerId);
        const hand = this.#cards.hands.get(viewerId) ?? [];

        if (seat === undefined) {
            return;
        }

        hand.forEach((sprite, index) => {
            const target = this.#cards.handTarget(
                seat,
                sprite,
                index,
                hand.length
            );

            this.#cards.settle(sprite, seat);
            gsap.to(sprite, {
                duration: 0.15,
                ease: "power2.out",
                y: target.y,
            });
        });
    }

    sync(room: RoomView | undefined) {
        this.#stop();
        this.#room = room;
        this.#cards.viewerId = room?.viewerId;
        this.#cards.playableIds = playableIds(room);
        this.#cards.clear();
        destroyChildren(this.#effectLayer);

        const game = room?.game;

        if (room === undefined || game === undefined) {
            this.#setPilesVisible(false);

            return;
        }

        this.#prepare(room);

        for (const player of game.players) {
            const sprites = (
                player.id === room.viewerId
                    ? sortHand(game.hand)
                    : Array.from({ length: player.handSize }, () => undefined)
            ).map((card) => this.#cards.create(card, player.id));

            this.#cards.hands.set(player.id, sprites);
            this.#cards.placeHand(player.id);
        }

        if (game.discardTop !== undefined) {
            this.#cards.discardTop = this.#cards.createPileCard(
                game.discardTop
            );
        }
    }

    #finishPlay() {
        const resolve = this.#resolvePlay;

        this.#resolvePlay = undefined;
        this.#timeline = undefined;
        resolve?.();
    }

    #prepare(room: RoomView) {
        const { game } = room;

        if (game === undefined) {
            return;
        }

        const { height, width } = this.#app.screen;
        const layout = computeLayout(
            {
                density: window.devicePixelRatio,
                height,
                insets: readSafeArea(),
                width,
            },
            game.players.map((player) => player.id),
            room.viewerId
        );

        this.#cards.layout = layout;
        this.table.position.set(layout.origin.x, layout.origin.y);
        this.table.scale.set(layout.unit);
        this.#deckSlot.position.set(layout.deck.x, layout.deck.y);
        // The whole stack is tappable, not just its top card.
        this.#deckSlot.hitArea = new Rectangle(
            -CARD_WIDTH / 2,
            -CARD_HEIGHT / 2,
            CARD_WIDTH + deckStackWidth(game.deckSize),
            CARD_HEIGHT
        );
        this.#discardSlot.position.set(layout.discard.x, layout.discard.y);
        this.#deckStack.position.set(layout.deck.x, layout.deck.y);
        this.#deckStack.visible = game.deckSize > 0;

        this.#deckStack.children.forEach((sprite, index) => {
            sprite.visible =
                index >= MAX_DECK_STACK - deckStackCount(game.deckSize);
        });

        this.#setPilesVisible(true);
    }

    #setPilesVisible(visible: boolean) {
        this.#deckSlot.visible = visible;
        this.#discardSlot.visible = visible;
        this.#deckStack.visible = visible && this.#deckStack.visible;
    }

    #stop() {
        const timeline = this.#timeline;

        this.#timeline = undefined;
        timeline?.kill();
        this.#finishPlay();
    }
}

const playableIds = (
    room: RoomView | undefined
): ReadonlySet<string> | undefined => {
    const controls = getControls(room, {
        animating: false,
        awaitingServer: false,
    });

    return controls.isMyTurn ? new Set(controls.playableIds) : undefined;
};

const drawSlot = (graphics: Graphics) => {
    graphics
        .rect(-CARD_WIDTH / 2, -CARD_HEIGHT / 2, CARD_WIDTH, CARD_HEIGHT)
        .fill(PAPER)
        .stroke({ alignment: 1, color: INK, width: 1 });
};

export type { TableHandlers };
export { TableScene };
