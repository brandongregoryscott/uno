import { Application } from "pixi.js";
import { TableActions } from "../table-actions";
import { PIXEL_FONT } from "./add-popup";
import { connectTableScene } from "./connect-table-scene";
import { TableScene } from "./table-scene";

type TableHandle = {
    destroy: () => void;
};

const createTable = async (host: HTMLElement): Promise<TableHandle> => {
    const app = new Application();

    // The popups are drawn with whatever font is ready when they first show.
    await document.fonts.load(`10px "${PIXEL_FONT}"`);
    await app.init({
        antialias: false,
        autoDensity: true,
        // The windows behind the cards are HTML, so the canvas is see-through.
        backgroundAlpha: 0,
        resizeTo: host,
        resolution: window.devicePixelRatio,
        roundPixels: true,
    });

    host.appendChild(app.canvas);

    const scene = new TableScene(app, {
        onDeckTap: () => TableActions.tapDeck(),
        onDiscardTap: () => TableActions.playSelected(),
        onHandCardTap: (cardId) => TableActions.tapHandCard(cardId),
    });

    const handleResize = () => scene.resize();

    // Browser zoom changes the pixel ratio, and pixel art blurs if it's stale.
    const handleZoom = () => {
        const { devicePixelRatio } = window;

        if (app.renderer.resolution === devicePixelRatio) {
            return;
        }

        const { height, width } = app.screen;

        app.renderer.resize(width, height, devicePixelRatio);
    };

    app.renderer.on("resize", handleResize);
    window.addEventListener("resize", handleZoom);

    const disconnect = connectTableScene(scene);

    return {
        destroy: () => {
            disconnect();
            window.removeEventListener("resize", handleZoom);
            app.renderer.off("resize", handleResize);
            scene.destroy();
            app.destroy(true);
        },
    };
};

export type { TableHandle };
export { createTable };
