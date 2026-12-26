import type { Card } from "@uno/engine";
import { sortHand } from "../sort-hand";
import { MiniCard } from "./mini-card";

type LeftoverCardsProps = {
    cards: readonly Card[];
};

const MAX_CARDS = 5;

const LeftoverCards = (props: LeftoverCardsProps) => {
    const { cards } = props;

    const extra = cards.length - MAX_CARDS;

    return (
        <>
            {sortHand(cards)
                .slice(0, MAX_CARDS)
                .map((card) => (
                    <MiniCard card={card} key={card.id} />
                ))}
            {extra > 0 && <span className="extra-cards">+{extra}</span>}
        </>
    );
};

export { LeftoverCards };
