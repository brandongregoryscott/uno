import { GAME_CODE_ALPHABET, GAME_CODE_LENGTH } from "@uno/protocol";
import {
    createHash,
    randomBytes,
    randomInt,
    scrypt,
    timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";

const SALT_BYTES = 16;

const KEY_BYTES = 32;

const TOKEN_BYTES = 32;

const PLAYER_ID_BYTES = 6;

const scryptAsync = promisify(scrypt) as (
    password: string,
    salt: Buffer,
    keyLength: number
) => Promise<Buffer>;

class Secrets {
    static generateGameCode(): string {
        return Array.from(
            { length: GAME_CODE_LENGTH },
            () => GAME_CODE_ALPHABET[randomInt(GAME_CODE_ALPHABET.length)]
        ).join("");
    }

    static generatePlayerId(): string {
        return randomBytes(PLAYER_ID_BYTES).toString("base64url");
    }

    static generateSeed(): number {
        return randomInt(2 ** 31);
    }

    static generateToken(): string {
        return randomBytes(TOKEN_BYTES).toString("base64url");
    }

    static async hashPassword(password: string): Promise<string> {
        const salt = randomBytes(SALT_BYTES);
        const key = await scryptAsync(password, salt, KEY_BYTES);

        return `${salt.toString("hex")}:${key.toString("hex")}`;
    }

    static hashToken(token: string): string {
        return createHash("sha256").update(token).digest("hex");
    }

    static async verifyPassword(
        password: string,
        passwordHash: string
    ): Promise<boolean> {
        const [saltHex, keyHex] = passwordHash.split(":");

        if (saltHex === undefined || keyHex === undefined) {
            return false;
        }

        const expected = Buffer.from(keyHex, "hex");
        const actual = await scryptAsync(
            password,
            Buffer.from(saltHex, "hex"),
            expected.length
        );

        return timingSafeEqual(actual, expected);
    }
}

export { Secrets };
