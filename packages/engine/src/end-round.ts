import { sum, sumBy } from "lodash-es";
import type { GameEvent, GameState, PlayerState } from "./game-state";
import { cardPoints } from "./card";

// The winner scores the cards everyone else is left holding.
const endRound = (
    draft: GameState,
    winner: PlayerState,
    events: GameEvent[]
) => {
    const cardTotals = Object.fromEntries(
        draft.players.map((player) => [
            player.id,
            sumBy(player.hand, cardPoints),
        ])
    );
    const points = sum(Object.values(cardTotals));

    winner.score += points;
    draft.drawnCardId = undefined;
    draft.unoCallerId = undefined;
    draft.unoTargetId = undefined;
    draft.lastRoundResult = {
        cardTotals,
        hands: Object.fromEntries(
            draft.players.map((player) => [player.id, [...player.hand]])
        ),
        points,
        winnerId: winner.id,
    };
    events.push({ result: draft.lastRoundResult, type: "roundEnded" });

    if (winner.score < draft.settings.targetScore) {
        draft.phase = "roundOver";

        return;
    }

    draft.phase = "gameOver";
    draft.winnerId = winner.id;
    events.push({ type: "gameEnded", winnerId: winner.id });
};

export { endRound };
