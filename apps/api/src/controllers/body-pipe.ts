import type { PipeTransform } from "@nestjs/common";
import type { z } from "zod";
import { ApiException } from "./api-exception";

/** Validates a request body with a protocol schema. */
class BodyPipe<T> implements PipeTransform<unknown, T> {
    readonly #schema: z.ZodType<T>;

    constructor(schema: z.ZodType<T>) {
        this.#schema = schema;
    }

    transform(value: unknown): T {
        const parsed = this.#schema.safeParse(value);

        if (!parsed.success) {
            throw ApiException.fromApiError("invalidRequest");
        }

        return parsed.data;
    }
}

export { BodyPipe };
