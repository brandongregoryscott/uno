import type { GameState } from "./game-state";
import { nextPlayerIndex } from "./current-player";

const advanceTurn = (draft: GameState) => {
    draft.currentPlayerIndex = nextPlayerIndex(draft);
    draft.drawnCardId = undefined;
    draft.turn += 1;
    draft.turnStage = "play";
    draft.unoCallerId = undefined;
};

export { advanceTurn };
