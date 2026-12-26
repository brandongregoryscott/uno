import type { Card } from "@uno/engine";
import type { Renderer, Texture } from "pixi.js";
import { COLORS } from "@uno/engine";
import { first } from "lodash-es";
import { Graphics, Rectangle } from "pixi.js";
import type { Bitmap } from "./card-art";
import { COLOR_VALUES } from "../color-values";
import { CARD_ART } from "./card-art";
import { CARD_HEIGHT, CARD_WIDTH } from "./table-layout";

// Cards the viewer can't play are dimmed on their turn
type CardLook = "dimmed" | "large" | "selected" | "small";

type Palette = {
    ground: number;
    ink: number;
};

type BitmapOptions = {
    color: number;
    left: number;
    scale?: number;
    top: number;
};

type WildSquaresOptions = {
    gap: number;
    left: number;
    size: number;
    top: number;
};

const INK = 0x141414;

const PAPER = 0xf2f2ea;

const SMALL_WIDTH = 11;

const SMALL_HEIGHT = 15;

// Room around the card for its shadow, equal on every side so it stays centered.
const MARGIN = 1;

class CardTextures {
    readonly #cache = new Map<string, Texture>();

    readonly #renderer: Renderer;

    constructor(renderer: Renderer) {
        this.#renderer = renderer;
    }

    back(look: CardLook): Texture {
        return look === "small"
            ? this.#get("back-small", SMALL_WIDTH, SMALL_HEIGHT, () =>
                  drawBack(SMALL_WIDTH, SMALL_HEIGHT, 2)
              )
            : this.#get("back", CARD_WIDTH, CARD_HEIGHT, () =>
                  drawBack(CARD_WIDTH, CARD_HEIGHT, 3)
              );
    }

    destroy() {
        for (const texture of this.#cache.values()) {
            texture.destroy(true);
        }

        this.#cache.clear();
    }

    face(card: Card, look: CardLook): Texture {
        const { color = "wild", value } = card;

        return this.#get(
            `${color}-${value}-${look}`,
            CARD_WIDTH,
            CARD_HEIGHT,
            () => drawFace(card, look)
        );
    }

    #get(
        key: string,
        width: number,
        height: number,
        draw: () => Graphics
    ): Texture {
        const cached = this.#cache.get(key);

        if (cached !== undefined) {
            return cached;
        }

        const graphics = draw();
        const texture = this.#renderer.generateTexture({
            antialias: false,
            frame: new Rectangle(
                -MARGIN,
                -MARGIN,
                width + MARGIN * 2,
                height + MARGIN * 2
            ),
            resolution: 1,
            target: graphics,
            textureSourceOptions: { scaleMode: "nearest" },
        });

        graphics.destroy();
        this.#cache.set(key, texture);

        return texture;
    }
}

const facePalette = (card: Card, look: CardLook): Palette => {
    if (look === "dimmed") {
        return { ground: PAPER, ink: INK };
    }

    if (card.color === undefined) {
        return { ground: INK, ink: PAPER };
    }

    return {
        ground: COLOR_VALUES[card.color],
        // Paper is hard to read on yellow
        ink: card.color === "yellow" ? INK : PAPER,
    };
};

const drawFace = (card: Card, look: CardLook): Graphics => {
    const { ground, ink } = facePalette(card, look);

    const graphics = new Graphics();
    const glyph = CARD_ART.VALUE_GLYPHS[card.value];

    cutRect(graphics, 1, 1, CARD_WIDTH, CARD_HEIGHT, INK);
    cutRect(graphics, 0, 0, CARD_WIDTH, CARD_HEIGHT, INK);

    if (look === "selected") {
        cutRect(graphics, 1, 1, CARD_WIDTH - 2, CARD_HEIGHT - 2, PAPER);
        cutRect(graphics, 3, 3, CARD_WIDTH - 6, CARD_HEIGHT - 6, ground);
    } else {
        cutRect(graphics, 1, 1, CARD_WIDTH - 2, CARD_HEIGHT - 2, ground);
    }

    drawBitmap(graphics, glyph, { color: ink, left: 4, top: 5 });

    if (card.color === undefined) {
        drawWildSquares(graphics, { gap: 1, left: 4, size: 3, top: 15 });
        drawWildSquares(graphics, { gap: 1, left: 12, size: 10, top: 24 });

        return graphics;
    }

    // The color still shows on a dimmed card, in its shape
    drawBitmap(graphics, CARD_ART.COLOR_SHAPES[card.color], {
        color: look === "dimmed" ? COLOR_VALUES[card.color] : ink,
        left: 4,
        top: 15,
    });

    const width = first(glyph)?.length ?? 0;
    const scale = width > glyph.length ? 2 : 3;

    drawBitmap(graphics, glyph, {
        color: look === "dimmed" ? COLOR_VALUES[card.color] : ink,
        left: CARD_WIDTH - 4 - width * scale,
        scale,
        top: CARD_HEIGHT - 5 - glyph.length * scale,
    });

    return graphics;
};

// One square of each color.
const drawWildSquares = (graphics: Graphics, options: WildSquaresOptions) => {
    const { gap, left, size, top } = options;

    COLORS.forEach((color, index) => {
        graphics
            .rect(
                left + (index % 2) * (size + gap),
                top + Math.floor(index / 2) * (size + gap),
                size,
                size
            )
            .fill(COLOR_VALUES[color]);
    });
};

const drawBack = (width: number, height: number, inset: number): Graphics => {
    const graphics = new Graphics();

    cutRect(graphics, 0, 0, width, height, INK);
    cutRect(graphics, 1, 1, width - 2, height - 2, PAPER);

    for (let row = inset; row < height - inset; row++) {
        for (let column = inset; column < width - inset; column++) {
            if (
                (column + row) % 4 === 0 ||
                (column - row + height * 4) % 4 === 0
            ) {
                graphics.rect(column, row, 1, 1).fill(INK);
            }
        }
    }

    return graphics;
};

const drawBitmap = (
    graphics: Graphics,
    bitmap: Bitmap,
    options: BitmapOptions
) => {
    const { color, left, scale = 1, top } = options;

    bitmap.forEach((pixels, row) => {
        [...pixels].forEach((pixel, column) => {
            if (pixel === "#") {
                graphics
                    .rect(
                        left + column * scale,
                        top + row * scale,
                        scale,
                        scale
                    )
                    .fill(color);
            }
        });
    });
};

// A rectangle with its corner pixels cut off.
const cutRect = (
    graphics: Graphics,
    left: number,
    top: number,
    width: number,
    height: number,
    color: number
) => {
    graphics
        .rect(left + 1, top, width - 2, height)
        .fill(color)
        .rect(left, top + 1, width, height - 2)
        .fill(color);
};

export type { CardLook };
export { CardTextures, INK, PAPER };
