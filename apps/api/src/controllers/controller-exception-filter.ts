import type { ArgumentsHost, ExceptionFilter } from "@nestjs/common";
import type { Response } from "express";
import { Catch, HttpException, NotFoundException } from "@nestjs/common";
import { logRequestError } from "../logger";
import { ApiException } from "./api-exception";

@Catch()
class ControllerExceptionFilter implements ExceptionFilter {
    catch(error: unknown, host: ArgumentsHost): void {
        const response = host.switchToHttp().getResponse<Response>();
        const expected = toApiException(error);

        if (expected === undefined) {
            logRequestError(response, error);
        }

        if (response.headersSent) {
            response.destroy();

            return;
        }

        const exception =
            expected ?? ApiException.fromApiError("internalError");

        response.status(exception.getStatus()).json(exception.getResponse());
    }
}

const toApiException = (error: unknown): ApiException | undefined => {
    if (error instanceof ApiException) {
        return error;
    }

    if (error instanceof NotFoundException) {
        return ApiException.fromApiError("notFound");
    }

    // Nest wraps body parser and URL decoding errors in its own 4xx exceptions.
    if (error instanceof HttpException && error.getStatus() < 500) {
        return ApiException.fromApiError("invalidRequest");
    }

    return undefined;
};

export { ControllerExceptionFilter };
