import { Controller, Get } from "@nestjs/common";

@Controller("health")
class HealthController {
    @Get()
    getHealth() {
        return { ok: true };
    }
}

export { HealthController };
