import type { Container } from "pixi.js";

const makeButton = (target: Container, onTap: () => void) => {
    target.eventMode = "static";
    target.cursor = "pointer";
    target.on("pointertap", onTap);
};

export { makeButton };
