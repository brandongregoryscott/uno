import {
    MAX_TARGET_SCORE,
    MIN_TARGET_SCORE,
    TARGET_SCORE_STEP,
} from "@uno/engine";
import { z } from "zod";

type RoomSettings = z.infer<typeof roomSettingsSchema>;

const MIN_TURN_TIMER_SECONDS = 15;

const MAX_TURN_TIMER_SECONDS = 300;

const DEFAULT_ROOM_SETTINGS: RoomSettings = {
    targetScore: 200,
    turnTimerSeconds: 60,
};

const roomSettingsSchema = z.object({
    targetScore: z
        .number()
        .int()
        .min(MIN_TARGET_SCORE)
        .max(MAX_TARGET_SCORE)
        .multipleOf(TARGET_SCORE_STEP),
    turnTimerSeconds: z
        .number()
        .int()
        .min(MIN_TURN_TIMER_SECONDS)
        .max(MAX_TURN_TIMER_SECONDS)
        .nullable(),
});

export type { RoomSettings };
export {
    DEFAULT_ROOM_SETTINGS,
    MAX_TURN_TIMER_SECONDS,
    MIN_TURN_TIMER_SECONDS,
    roomSettingsSchema,
};
