import type { Direction } from "@uno/engine";
import type { Bitmap } from "../table/card-art";
import { PixelArt } from "./pixel-art";

type DirectionArrowProps = {
    direction: Direction;
};

const ARROW: Bitmap = [
    ".....#..",
    ".....##.",
    "########",
    ".....##.",
    ".....#..",
];

// Which way play moves along the row of opponents above the table.
const DirectionArrow = (props: DirectionArrowProps) => (
    <PixelArt
        bitmap={ARROW}
        className={props.direction === 1 ? "arrow" : "arrow reversed"}
    />
);

export { DirectionArrow };
