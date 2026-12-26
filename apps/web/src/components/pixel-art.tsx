import { first } from "lodash-es";
import type { Bitmap } from "../table/card-art";

type PixelArtProps = {
    bitmap: Bitmap;
    className?: string;
};

// Card art in HTML, at one art pixel per character.
const PixelArt = (props: PixelArtProps) => {
    const { bitmap, className = "" } = props;

    const width = first(bitmap)?.length ?? 0;
    const height = bitmap.length;

    return (
        <svg
            aria-hidden={true}
            className={`pixel-art ${className}`}
            shapeRendering="crispEdges"
            style={{
                height: `calc(var(--px) * ${height})`,
                width: `calc(var(--px) * ${width})`,
            }}
            viewBox={`0 0 ${width} ${height}`}>
            <path d={bitmapPath(bitmap)} fill="currentColor" />
        </svg>
    );
};

const bitmapPath = (bitmap: Bitmap): string =>
    bitmap
        .flatMap((pixels, row) =>
            [...pixels.matchAll(/#+/g)].map(
                ({ 0: run, index }) =>
                    `M${index} ${row}h${run.length}v1h-${run.length}z`
            )
        )
        .join("");

export { PixelArt };
