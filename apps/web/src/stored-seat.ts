import { isString } from "lodash-es";

type StoredSeat = {
    playerId: string;
    token: string;
};

const loadSeat = (code: string): StoredSeat | undefined => {
    const raw = localStorage.getItem(seatKey(code));

    if (raw === null) {
        return undefined;
    }

    try {
        const parsed = JSON.parse(raw) as Partial<StoredSeat>;

        if (isString(parsed.playerId) && isString(parsed.token)) {
            return { playerId: parsed.playerId, token: parsed.token };
        }
    } catch {
        return undefined;
    }

    return undefined;
};

const saveSeat = (code: string, seat: StoredSeat) => {
    localStorage.setItem(seatKey(code), JSON.stringify(seat));
};

const clearSeat = (code: string) => {
    localStorage.removeItem(seatKey(code));
};

const seatKey = (code: string) => `uno:seat:${code}`;

export type { StoredSeat };
export { clearSeat, loadSeat, saveSeat };
