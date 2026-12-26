import type { CSSProperties } from "react";
import type { Point, Rect } from "./table-layout";

const place = (rect: Rect): CSSProperties => ({
    ...at(rect),
    height: artPixels(rect.height),
    width: artPixels(rect.width),
});

const at = (point: Point): CSSProperties => {
    const { x, y } = point;

    return {
        left: artPixels(x),
        top: artPixels(y),
    };
};

const artPixels = (value: number) => `calc(var(--px) * ${value})`;

export { artPixels, at, place };
