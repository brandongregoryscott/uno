import { COLORS, MAX_PLAYERS } from "@uno/engine";
import { z } from "zod";
import { roomSettingsSchema } from "./room-settings";

type ClientMessage = z.infer<typeof clientMessageSchema>;

type ClientGameAction = z.infer<typeof gameActionSchema>;

const playerIdSchema = z.string().max(64);

const gameActionSchema = z.discriminatedUnion("type", [
    z.object({ type: z.literal("callUno") }),
    z.object({ playerId: playerIdSchema, type: z.literal("catchUno") }),
    z.object({ type: z.literal("draw") }),
    z.object({ type: z.literal("pass") }),
    z.object({
        cardId: z.string().max(3),
        color: z.enum(COLORS).optional(),
        type: z.literal("play"),
    }),
]);

const clientMessageSchema = z.discriminatedUnion("type", [
    z.object({ action: gameActionSchema, type: z.literal("action") }),
    z.object({ type: z.literal("startGame") }),
    z.object({
        count: z
            .number()
            .int()
            .min(1)
            .max(MAX_PLAYERS - 1),
        type: z.literal("addBots"),
    }),
    z.object({
        settings: roomSettingsSchema,
        type: z.literal("updateSettings"),
    }),
    z.object({ playerId: playerIdSchema, type: z.literal("kick") }),
    z.object({ type: z.literal("leave") }),
    z.object({ type: z.literal("rematch") }),
]);

export type { ClientGameAction, ClientMessage };
export { clientMessageSchema, gameActionSchema };
