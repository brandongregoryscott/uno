import type { Direction, GameState, PlayerState } from "./game-state";

type Seating = {
    currentPlayerIndex: number;
    direction: Direction;
    players: readonly unknown[];
};

const currentPlayer = (state: GameState): PlayerState =>
    playerAt(state, state.currentPlayerIndex);

const nextPlayerIndex = (state: Seating): number => {
    const { currentPlayerIndex, direction, players } = state;

    return (currentPlayerIndex + direction + players.length) % players.length;
};

const playerAt = (state: GameState, index: number): PlayerState => {
    const player = state.players[index];

    if (player === undefined) {
        throw new RangeError(`No player at index ${index}`);
    }

    return player;
};

export { currentPlayer, nextPlayerIndex, playerAt };
