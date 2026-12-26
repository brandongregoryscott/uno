import type { Color } from "@uno/engine";
import { CARD_ART } from "../table/card-art";
import { PixelArt } from "./pixel-art";

type ColorSwatchProps = {
    color: Color;
};

const ColorSwatch = (props: ColorSwatchProps) => {
    const { color } = props;

    return (
        <span className={`swatch card-${color}`}>
            <PixelArt bitmap={CARD_ART.COLOR_SHAPES[color]} />
        </span>
    );
};

export { ColorSwatch };
