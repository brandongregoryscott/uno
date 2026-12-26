import type { gsap } from "gsap";
import type { TextStyleOptions } from "pixi.js";
import { Container, Graphics, Text } from "pixi.js";
import type { Point } from "./table-layout";
import { INK, PAPER } from "./card-textures";

type PopupOptions = {
    at: number;
    layer: Container;
    point: Point;
    text: string;
    // Size of one art pixel in CSS pixels
    unit: number;
};

const POPUP_HOLD_SECONDS = 0.7;

const PIXEL_FONT = "Desk Pixel";

const POPUP_STYLE: TextStyleOptions = {
    fill: PAPER,
    fontFamily: PIXEL_FONT,
    fontSize: 10,
    lineHeight: 10,
};

const POPUP_HEIGHT = 13;

const POPUP_PADDING = 5;

// A label that pops up over the table and goes away by itself.
const addPopup = (timeline: gsap.core.Timeline, options: PopupOptions) => {
    const { at, layer, point, text, unit } = options;

    const caption = new Text({
        anchor: 0.5,
        resolution: unit * window.devicePixelRatio,
        style: POPUP_STYLE,
        text,
    });
    const width = Math.ceil(caption.width) + POPUP_PADDING * 2;
    const label = new Container();

    label.addChild(
        new Graphics()
            .rect(
                -Math.round(width / 2),
                -Math.round(POPUP_HEIGHT / 2),
                width,
                POPUP_HEIGHT
            )
            .fill(INK)
            .stroke({ alignment: 0, color: PAPER, width: 1 }),
        caption
    );
    label.position.set(point.x, point.y);
    label.alpha = 0;
    layer.addChild(label);

    timeline.set(label, { alpha: 1 }, at);
    timeline.to(label, { duration: 0.15, y: point.y - 4 }, at);

    timeline.call(
        () => label.destroy({ children: true }),
        undefined,
        at + POPUP_HOLD_SECONDS
    );
};

export { addPopup, PIXEL_FONT };
