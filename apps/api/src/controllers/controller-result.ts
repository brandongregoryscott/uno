import type { ApiErrorCode, ServerErrorCode } from "@uno/protocol";
import type { Result } from "../games/result";
import { ApiException } from "./api-exception";

/** Translates domain results at the controller, leaving services independent of Nest. */
class ControllerResult {
    static unwrap<T>(result: Result<T, ApiErrorCode>): T {
        if (!result.ok) {
            throw ApiException.fromApiError(result.error);
        }

        return result.value;
    }

    static unwrapCommand(result: Result<undefined, ServerErrorCode>): void {
        if (!result.ok) {
            throw ApiException.fromCommandError(result.error);
        }
    }
}

export { ControllerResult };
