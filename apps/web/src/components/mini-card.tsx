import type { Card } from "@uno/engine";
import { formatCard } from "../format-card";
import { CARD_ART } from "../table/card-art";
import { PixelArt } from "./pixel-art";

type MiniCardProps = {
    card: Card;
};

const MiniCard = (props: MiniCardProps) => {
    const { card } = props;

    return (
        <span
            aria-label={formatCard(card)}
            className={`mini-card card-${card.color ?? "wild"}`}
            role="img">
            <PixelArt bitmap={CARD_ART.VALUE_GLYPHS[card.value]} />
        </span>
    );
};

export { MiniCard };
