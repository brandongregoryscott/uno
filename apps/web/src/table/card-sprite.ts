import type { Card } from "@uno/engine";
import { gsap } from "gsap";
import { Container, Sprite } from "pixi.js";
import type { CardLook, CardTextures } from "./card-textures";

const FLIP_HALF_SECONDS = 0.11;

class CardSprite extends Container {
    readonly #sprite: Sprite;

    readonly #textures: CardTextures;

    card?: Card;

    // Where the card goes in a sorted hand, known before it's turned over
    order = 0;

    #look: CardLook = "large";

    constructor(textures: CardTextures, card?: Card) {
        super();
        this.#textures = textures;
        this.#sprite = new Sprite({ anchor: 0.5 });
        this.addChild(this.#sprite);
        this.show(card);
    }

    flip(card: Card | undefined): gsap.core.Timeline {
        return gsap
            .timeline()
            .to(this.#sprite.scale, {
                duration: FLIP_HALF_SECONDS,
                ease: "power1.in",
                x: 0,
            })
            .call(() => this.show(card))
            .to(this.#sprite.scale, {
                duration: FLIP_HALF_SECONDS,
                ease: "power1.out",
                x: 1,
            });
    }

    setLook(look: CardLook) {
        this.#look = look;
        this.show(this.card);
    }

    show(card: Card | undefined) {
        this.card = card;
        this.#sprite.texture =
            card === undefined
                ? this.#textures.back(this.#look)
                : this.#textures.face(card, this.#look);
    }
}

export { CardSprite };
