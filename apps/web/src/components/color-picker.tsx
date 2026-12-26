import { COLORS } from "@uno/engine";
import { COLOR_NAMES } from "../color-values";
import { TableActions } from "../table-actions";
import { ColorSwatch } from "./color-swatch";

type ColorPickerProps = {
    disabled: boolean;
};

// Plays the selected wild card with the color that's pressed.
const ColorPicker = (props: ColorPickerProps) => {
    const { disabled } = props;

    return (
        <div aria-label="Pick a color" className="color-picker" role="group">
            {COLORS.map((color) => {
                const handlePick = () => TableActions.playSelected(color);

                return (
                    <button
                        aria-label={COLOR_NAMES[color]}
                        className="button"
                        disabled={disabled}
                        key={color}
                        onClick={handlePick}
                        type="button">
                        <ColorSwatch color={color} />
                    </button>
                );
            })}
        </div>
    );
};

export { ColorPicker };
