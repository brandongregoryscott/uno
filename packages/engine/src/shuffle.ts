type ShuffleResult<T> = {
    items: T[];
    rngState: number;
};

const shuffle = <T>(
    items: readonly T[],
    rngState: number
): ShuffleResult<T> => {
    const shuffled = [...items];
    let state = rngState;

    for (let index = shuffled.length - 1; index > 0; index--) {
        const step = nextRandom(state);

        state = step.rngState;

        const swapIndex = Math.floor(step.value * (index + 1));
        const current = shuffled[index] as T;

        shuffled[index] = shuffled[swapIndex] as T;
        shuffled[swapIndex] = current;
    }

    return { items: shuffled, rngState: state };
};

const nextRandom = (rngState: number) => {
    const nextState = (rngState + 0x6d2b79f5) | 0;
    let mixed = Math.imul(nextState ^ (nextState >>> 15), nextState | 1);

    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);

    return {
        rngState: nextState,
        value: ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296,
    };
};

export { shuffle };
