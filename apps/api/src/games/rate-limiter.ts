import { isEmpty } from "lodash-es";

class RateLimiter {
    readonly #hits = new Map<string, number[]>();

    readonly #limit: number;

    readonly #windowMs: number;

    constructor(limit: number, windowMs: number) {
        this.#limit = limit;
        this.#windowMs = windowMs;
    }

    consume(key: string, now = Date.now()): boolean {
        const hits = this.#recentHits(key, now);

        if (hits.length >= this.#limit) {
            return false;
        }

        hits.push(now);
        this.#hits.set(key, hits);

        return true;
    }

    isLimited(key: string, now = Date.now()): boolean {
        return this.#recentHits(key, now).length >= this.#limit;
    }

    prune(now = Date.now()) {
        for (const key of this.#hits.keys()) {
            if (isEmpty(this.#recentHits(key, now))) {
                this.#hits.delete(key);
            }
        }
    }

    #recentHits(key: string, now: number): number[] {
        const cutoff = now - this.#windowMs;
        const hits = (this.#hits.get(key) ?? []).filter(
            (timestamp) => timestamp > cutoff
        );

        this.#hits.set(key, hits);

        return hits;
    }
}

export { RateLimiter };
