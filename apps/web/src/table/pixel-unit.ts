// The whole client is drawn on a grid of "art pixels". Each screen shape has a
// minimum size in art pixels, and the unit is the biggest size that still fits.
const TALL_MIN = { height: 300, width: 186 };

const WIDE_MIN = { height: 236, width: 380 };

const TALL_MAX_RATIO = 1.05;

const WHOLE_PIXELS_FROM = 3;

// Size of one art pixel in CSS pixels. It lands on whole device pixels so edges
// stay sharp, except on small low-density screens where that's too coarse.
const pixelUnit = (width: number, height: number, density: number): number => {
    const min = isTall(width, height) ? TALL_MIN : WIDE_MIN;
    const fit = density * Math.min(width / min.width, height / min.height);
    const devicePixels =
        fit >= WHOLE_PIXELS_FROM ? Math.floor(fit) : Math.floor(fit * 2) / 2;

    return Math.max(devicePixels, 1) / density;
};

const isTall = (width: number, height: number) =>
    width < height * TALL_MAX_RATIO;

const applyPixelUnit = () => {
    const { clientHeight, clientWidth, dataset, style } =
        document.documentElement;

    // The on-screen keyboard shrinks some browsers' viewport. Keep the form still.
    if (
        document.activeElement instanceof HTMLInputElement &&
        dataset.width === String(clientWidth)
    ) {
        return;
    }

    const unit = pixelUnit(clientWidth, clientHeight, window.devicePixelRatio);

    style.setProperty("--px", `${unit}px`);
    dataset.width = String(clientWidth);
    dataset.layout = isTall(clientWidth, clientHeight) ? "tall" : "wide";
};

const watchPixelUnit = () => {
    applyPixelUnit();
    window.addEventListener("resize", applyPixelUnit);
};

export { isTall, pixelUnit, watchPixelUnit };
