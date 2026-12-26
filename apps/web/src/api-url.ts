const API_URL = (
    (import.meta.env.VITE_API_URL as string | undefined) ??
    "http://localhost:3638"
).replace(/\/$/, "");

export { API_URL };
