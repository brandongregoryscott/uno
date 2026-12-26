import { isPlainObject, isString, mapValues } from "lodash-es";

const GAME_PATH = /\/g\/[^/?#\s]+/g;

/** Game codes work as invites, so they're taken out of anything we report. */
const hideGameCodes = <T>(value: T): T => hide(value) as T;

const hide = (value: unknown): unknown => {
    if (isString(value)) {
        return value.replaceAll(GAME_PATH, "/g/:code");
    }

    if (Array.isArray(value)) {
        return value.map(hide);
    }

    return isPlainObject(value) ? mapValues(value as object, hide) : value;
};

export { hideGameCodes };
