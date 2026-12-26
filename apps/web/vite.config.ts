import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const config = defineConfig({
    plugins: [react()],
    server: {
        port: 3637,
        strictPort: true,
    },
});

export { config as default };
