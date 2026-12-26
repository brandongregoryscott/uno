import { z } from "zod";

const GAME_CODE_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";

const GAME_CODE_LENGTH = 12;

const gameCodeSchema = z
    .string()
    .regex(new RegExp(`^[${GAME_CODE_ALPHABET}]{${GAME_CODE_LENGTH}}$`));

export { GAME_CODE_ALPHABET, GAME_CODE_LENGTH, gameCodeSchema };
