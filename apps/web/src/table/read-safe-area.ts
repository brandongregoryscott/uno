import type { Insets } from "./table-layout";

let probe: HTMLDivElement | undefined;

// env(safe-area-inset-*) is only readable from CSS, so measure it from a hidden
// element padded by it.
const readSafeArea = (): Insets => {
    if (probe === undefined) {
        probe = document.createElement("div");
        probe.style.cssText =
            "position: fixed; visibility: hidden; pointer-events: none;" +
            "padding: env(safe-area-inset-top) env(safe-area-inset-right)" +
            " env(safe-area-inset-bottom) env(safe-area-inset-left);";
        document.body.appendChild(probe);
    }

    const style = getComputedStyle(probe);

    return {
        bottom: parseFloat(style.paddingBottom),
        left: parseFloat(style.paddingLeft),
        right: parseFloat(style.paddingRight),
        top: parseFloat(style.paddingTop),
    };
};

export { readSafeArea };
