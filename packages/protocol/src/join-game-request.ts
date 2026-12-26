import { z } from "zod";

type JoinGameRequest = z.infer<typeof joinGameRequestSchema>;

const MAX_NAME_LENGTH = 20;

const MIN_PASSWORD_LENGTH = 4;

const MAX_PASSWORD_LENGTH = 64;

const playerNameSchema = z.string().trim().min(1).max(MAX_NAME_LENGTH);

const passwordSchema = z
    .string()
    .min(MIN_PASSWORD_LENGTH)
    .max(MAX_PASSWORD_LENGTH);

const joinGameRequestSchema = z.object({
    name: playerNameSchema,
    password: passwordSchema.optional(),
});

export type { JoinGameRequest };
export {
    joinGameRequestSchema,
    MAX_NAME_LENGTH,
    MAX_PASSWORD_LENGTH,
    MIN_PASSWORD_LENGTH,
    passwordSchema,
    playerNameSchema,
};
