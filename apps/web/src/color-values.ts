import type { Color } from "@uno/engine";

// The same colors as in styles.css
const COLOR_VALUES: Record<Color, number> = {
    blue: 0x1f50c8,
    green: 0x1c8a3c,
    red: 0xc8102e,
    yellow: 0xf5b800,
};

const COLOR_NAMES: Record<Color, string> = {
    blue: "Blue",
    green: "Green",
    red: "Red",
    yellow: "Yellow",
};

export { COLOR_NAMES, COLOR_VALUES };
