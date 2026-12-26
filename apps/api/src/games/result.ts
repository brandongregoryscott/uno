type Ok<T> = {
    ok: true;
    value: T;
};

type Err<E> = {
    error: E;
    ok: false;
};

type Result<T, E> = Err<E> | Ok<T>;

const ok = <T>(value: T): Ok<T> => ({ ok: true, value });

const err = <E>(error: E): Err<E> => ({ error, ok: false });

export type { Err, Ok, Result };
export { err, ok };
