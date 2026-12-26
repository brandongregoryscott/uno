import { z } from "zod";
import { passwordSchema, playerNameSchema } from "./join-game-request";
import { roomSettingsSchema } from "./room-settings";

type CreateGameRequest = z.infer<typeof createGameRequestSchema>;

const createGameRequestSchema = z.object({
    name: playerNameSchema,
    password: passwordSchema.optional(),
    settings: roomSettingsSchema.partial().optional(),
});

export type { CreateGameRequest };
export { createGameRequestSchema };
