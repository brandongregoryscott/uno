import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Analytics } from "./analytics";
import { App } from "./app";
import { watchPixelUnit } from "./table/pixel-unit";
import { trackGames } from "./track-games";
import "./styles.css";

Analytics.start();
trackGames();
watchPixelUnit();

const root = document.getElementById("root");

if (root !== null) {
    createRoot(root).render(
        <StrictMode>
            <App />
        </StrictMode>
    );
}
