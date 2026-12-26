import type { CanActivate, ExecutionContext } from "@nestjs/common";
import type { Request } from "express";
import { gameCodeSchema } from "@uno/protocol";
import { ApiException } from "../controllers/api-exception";

/** Treats malformed game codes as unknown routes, before the body is validated. */
class GameCodeGuard implements CanActivate {
    canActivate(context: ExecutionContext): boolean {
        const { code } = context.switchToHttp().getRequest<Request>().params;

        if (code !== undefined && !gameCodeSchema.safeParse(code).success) {
            throw ApiException.fromApiError("notFound");
        }

        return true;
    }
}

export { GameCodeGuard };
