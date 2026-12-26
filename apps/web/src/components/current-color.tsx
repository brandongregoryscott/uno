import type { Color } from "@uno/engine";
import { COLOR_NAMES } from "../color-values";
import { ColorSwatch } from "./color-swatch";

type CurrentColorProps = {
    // Left out when any color goes
    color?: Color;
};

const CurrentColor = (props: CurrentColorProps) => {
    const { color } = props;

    return color === undefined ? (
        "Any color"
    ) : (
        <>
            <ColorSwatch color={color} />
            <span>{COLOR_NAMES[color]}</span>
        </>
    );
};

export { CurrentColor };
