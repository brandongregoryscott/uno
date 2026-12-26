// The "UNO" mark, on a grid of 18 by 10.
const Logo = () => (
    <svg
        aria-label="Uno"
        className="logo"
        role="img"
        shapeRendering="crispEdges"
        viewBox="0 0 18 10">
        <path
            d="M0 0h2v8h1v-8h2v9h-1v1h-3v-1h-1zM6 0h2v2h1v2h1v-4h2v10h-2v-2h-1v-2h-1v4h-2zM14 0h3v1h1v8h-1v1h-3v-1h-1v-8h1zM15 2v6h1v-6z"
            fill="currentColor"
            fillRule="evenodd"
        />
    </svg>
);

export { Logo };
