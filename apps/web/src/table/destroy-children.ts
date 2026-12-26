import type { Container } from "pixi.js";

const destroyChildren = (container: Container) => {
    for (const child of container.removeChildren()) {
        child.destroy();
    }
};

export { destroyChildren };
