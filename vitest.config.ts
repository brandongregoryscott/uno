import { defineConfig } from "vitest/config";

const config = defineConfig({
    test: {
        include: ["{apps,packages}/*/src/**/*.test.ts"],
    },
});

export { config as default };
