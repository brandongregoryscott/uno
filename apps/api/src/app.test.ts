import type { SeatResponse, ServerMessage } from "@uno/protocol";
import { first, isString } from "lodash-es";
import { once } from "node:events";
import { createServer } from "node:http";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { App } from "./runtime/start-app";
import { startApp } from "./runtime/start-app";
import { TEST_ORIGIN, testConfig } from "./test-utils";

describe("app", () => {
    let app: App;
    let baseUrl: string;
    let controllers: AbortController[];

    beforeEach(async () => {
        app = await startApp(testConfig());
        baseUrl = `http://127.0.0.1:${app.port}`;
        controllers = [];
    });

    afterEach(async () => {
        for (const controller of controllers) {
            controller.abort();
        }

        await app.close();
    });

    const post = (path: string, body: unknown, origin = TEST_ORIGIN) =>
        fetch(`${baseUrl}${path}`, {
            body: JSON.stringify(body),
            headers: { "Content-Type": "application/json", Origin: origin },
            method: "POST",
        });

    const createSeat = async (): Promise<SeatResponse> =>
        (await (
            await post("/games", { name: "Alice", password: "secret" })
        ).json()) as SeatResponse;

    const joinSeat = async (code: string, name: string) =>
        (await (
            await post(`/games/${code}/join`, { name, password: "secret" })
        ).json()) as SeatResponse;

    const command = (code: string, token: string, body: unknown) =>
        fetch(`${baseUrl}/games/${code}/commands`, {
            body: JSON.stringify(body),
            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
                Origin: TEST_ORIGIN,
            },
            method: "POST",
        });

    const openStream = (code: string, token: string) => {
        const controller = new AbortController();

        controllers.push(controller);

        return fetch(`${baseUrl}/games/${code}/events`, {
            headers: { Authorization: `Bearer ${token}`, Origin: TEST_ORIGIN },
            signal: controller.signal,
        });
    };

    const connectSeat = async (seat: SeatResponse) => {
        const controller = new AbortController();

        controllers.push(controller);

        const response = await fetch(`${baseUrl}/games/${seat.code}/events`, {
            headers: {
                Authorization: `Bearer ${seat.token}`,
                Origin: TEST_ORIGIN,
            },
            signal: controller.signal,
        });

        const inbox = createInbox(response);

        return { close: () => controller.abort(), ended: inbox.ended, inbox };
    };

    describe("http", () => {
        it("reports health", async () => {
            const result = await fetch(`${baseUrl}/health`);

            expect(result.status).toBe(200);
            expect(await result.json()).toEqual({ ok: true });
        });

        it("reports health for HEAD probes without a response body", async () => {
            const result = await fetch(`${baseUrl}/health`, { method: "HEAD" });

            expect(result.status).toBe(200);
            expect(result.headers.get("content-type")).toContain(
                "application/json"
            );
            expect(await result.text()).toBe("");
        });

        it("does not retain the former health or API-prefixed routes", async () => {
            for (const path of ["/healthcheck", "/api/games"]) {
                const response = await fetch(`${baseUrl}${path}`);

                expect(response.status).toBe(404);
            }

            const response = await post("/api/games", { name: "Alice" });

            expect(response.status).toBe(404);
        });

        it("creates a game and returns a seat", async () => {
            const result = await post("/games", {
                name: "Alice",
                password: "secret",
            });

            expect(result.status).toBe(201);
            expect(await result.json()).toMatchObject({
                code: expect.stringMatching(/^[a-z2-9]{12}$/),
                playerId: expect.any(String),
                token: expect.any(String),
            });
        });

        it("rejects invalid bodies", async () => {
            const result = await post("/games", {
                name: "",
                password: "x",
            });

            expect(result.status).toBe(400);
            expect(await result.json()).toEqual({ error: "invalidRequest" });
        });

        it("rejects bodies that are too large", async () => {
            const result = await post("/games", {
                name: "Alice",
                password: "x".repeat(10_000),
            });

            expect(result.status).toBe(400);
        });

        it("returns JSON errors for malformed and empty request bodies", async () => {
            for (const body of ['{"name":', "", "null"]) {
                const result = await fetch(`${baseUrl}/games`, {
                    body,
                    headers: {
                        "Content-Type": "application/json",
                        Origin: TEST_ORIGIN,
                    },
                    method: "POST",
                });

                expect(result.status).toBe(400);
                expect(await result.json()).toEqual({
                    error: "invalidRequest",
                });
                expect(result.headers.get("access-control-allow-origin")).toBe(
                    TEST_ORIGIN
                );
            }
        });

        it("keeps unknown routes and invalid codes as JSON 404 responses", async () => {
            for (const path of [
                "/Games",
                "/games/",
                "/games/invalid",
                "/games/invalid/join",
            ]) {
                const result = await post(path, { name: "Alice" });

                expect(result.status).toBe(404);
                expect(await result.json()).toEqual({ error: "notFound" });
            }
        });

        it("reports an invalid code before validating the body", async () => {
            const result = await post("/games/invalid/join", { name: "" });

            expect(result.status).toBe(404);
            expect(await result.json()).toEqual({ error: "notFound" });
        });

        it("does not open streams for HEAD requests", async () => {
            const seat = await createSeat();
            const result = await fetch(`${baseUrl}/games/${seat.code}/events`, {
                headers: { Authorization: `Bearer ${seat.token}` },
                method: "HEAD",
                signal: AbortSignal.timeout(2000),
            });

            expect(result.status).toBe(404);
            expect(await result.text()).toBe("");
        });

        it("responds to CORS preflight before parsing a body", async () => {
            const result = await fetch(`${baseUrl}/games`, {
                headers: {
                    "Access-Control-Request-Method": "POST",
                    Origin: TEST_ORIGIN,
                },
                method: "OPTIONS",
            });

            expect(result.status).toBe(204);
            expect(result.headers.get("access-control-allow-origin")).toBe(
                TEST_ORIGIN
            );
            expect(result.headers.get("access-control-allow-headers")).toBe(
                "Authorization, Content-Type"
            );
            expect(await result.text()).toBe("");
        });

        it.each([false, true])(
            "uses trustProxy=%s for IP-based creation limits",
            async (trustProxy) => {
                await app.close();
                app = await startApp(
                    testConfig({ createLimit: 1, trustProxy })
                );
                baseUrl = `http://127.0.0.1:${app.port}`;

                const createFrom = (ip: string) =>
                    fetch(`${baseUrl}/games`, {
                        body: JSON.stringify({ name: "Alice" }),
                        headers: {
                            "Content-Type": "application/json",
                            "X-Forwarded-For": ip,
                        },
                        method: "POST",
                    });

                const allowed = await createFrom("192.0.2.1, 192.0.2.3");
                const second = await createFrom("192.0.2.2, 192.0.2.3");
                const repeated = await createFrom("192.0.2.1, 192.0.2.3");

                expect(allowed.status).toBe(201);
                expect(second.status).toBe(trustProxy ? 201 : 429);
                expect(repeated.status).toBe(429);
            }
        );

        it("summarizes a game for the join page", async () => {
            const { code } = await createSeat();

            const result = await fetch(`${baseUrl}/games/${code}`);

            expect(await result.json()).toEqual({
                maxPlayers: 8,
                passwordRequired: true,
                playerCount: 1,
                status: "lobby",
            });
        });

        it("returns 404 for unknown games", async () => {
            const result = await fetch(`${baseUrl}/games/zzzzzzzzzzzz`);

            expect(result.status).toBe(404);
        });

        it("rejects a wrong password with 401", async () => {
            const { code } = await createSeat();

            const result = await post(`/games/${code}/join`, {
                name: "Bob",
                password: "wrong",
            });

            expect(result.status).toBe(401);
        });

        it("rejects a join without a password when one is required", async () => {
            const { code } = await createSeat();

            const result = await post(`/games/${code}/join`, {
                name: "Bob",
            });

            expect(result.status).toBe(401);
        });

        it("lets anyone with the link join an open game", async () => {
            const { code } = (await (
                await post("/games", { name: "Alice" })
            ).json()) as SeatResponse;
            const summary = await fetch(`${baseUrl}/games/${code}`);

            const result = await post(`/games/${code}/join`, {
                name: "Bob",
            });

            expect(await summary.json()).toMatchObject({
                passwordRequired: false,
            });
            expect(result.status).toBe(200);
        });

        it("allows CORS only for configured origins", async () => {
            const allowed = await post(
                "/games",
                { name: "Alice", password: "secret" },
                TEST_ORIGIN
            );
            const denied = await post(
                "/games",
                { name: "Alice", password: "secret" },
                "https://evil.example"
            );

            expect(allowed.headers.get("access-control-allow-origin")).toBe(
                TEST_ORIGIN
            );
            expect(
                denied.headers.get("access-control-allow-origin")
            ).toBeNull();
        });
    });

    describe("metrics", () => {
        it("serves runtime metrics privately and keeps them off the public port", async () => {
            const publicResponse = await fetch(`${baseUrl}/metrics`);
            const response = await fetch(
                `http://127.0.0.1:${app.metricsPort}/metrics`
            );
            const text = await response.text();

            expect(publicResponse.status).toBe(404);
            expect(response.status).toBe(200);
            expect(response.headers.get("content-type")).toContain(
                "text/plain"
            );
            expect(text).toContain("process_resident_memory_bytes");
            expect(text).toContain("nodejs_eventloop_lag_p99_seconds");
        });

        it("uses router templates without game codes, passwords, queries, or tokens", async () => {
            const seat = await createSeat();

            await fetch(`${baseUrl}/games/${seat.code}?secret=private-query`);
            await joinSeat(seat.code, "Bob");
            await command(seat.code, "private-token", { type: "startGame" });

            const text = await fetch(
                `http://127.0.0.1:${app.metricsPort}/metrics`
            ).then((response) => response.text());

            expect(text).toContain(
                'http_request_duration_seconds_count{method="POST",route="/games",status_code="201"} 1'
            );
            expect(text).toContain('route="/games/:code",status_code="200"');
            expect(text).toContain(
                'route="/games/:code/join",status_code="200"'
            );
            expect(text).toContain(
                'route="/games/:code/commands",status_code="401"'
            );
            expect(text).not.toContain(seat.code);
            expect(text).not.toContain(seat.token);
            expect(text).not.toContain("private-query");
            expect(text).not.toContain("private-token");
            expect(text).not.toContain("Alice");
            expect(text).not.toContain("secret");
        });

        it("counts early validation failures with the selected route template", async () => {
            const response = await post("/games", { name: "" });
            const text = await fetch(
                `http://127.0.0.1:${app.metricsPort}/metrics`
            ).then((result) => result.text());

            expect(response.status).toBe(400);
            expect(text).toContain('route="/games",status_code="400"');
        });

        it("records JSON parser failures before route matching without exposing the path", async () => {
            const response = await fetch(
                `${baseUrl}/games/private-game/commands`,
                {
                    body: "{",
                    headers: { "Content-Type": "application/json" },
                    method: "POST",
                }
            );
            const text = await fetch(
                `http://127.0.0.1:${app.metricsPort}/metrics`
            ).then((result) => result.text());

            expect(response.status).toBe(400);
            expect(await response.json()).toEqual({ error: "invalidRequest" });
            expect(text).toContain('route="__unmatched__",status_code="400"');
            expect(text).not.toContain("private-game");
        });

        it("excludes health probes and scrapes from request counts", async () => {
            await fetch(`${baseUrl}/health`);
            await fetch(`${baseUrl}/health`, { method: "HEAD" });
            await fetch(`http://127.0.0.1:${app.metricsPort}/metrics`);

            const text = await fetch(
                `http://127.0.0.1:${app.metricsPort}/metrics`
            ).then((response) => response.text());

            expect(text).not.toContain("http_request_duration_seconds_count{");
        });

        it("bounds labels for unknown paths and unusual HTTP methods", async () => {
            await fetch(`${baseUrl}/private-path-one`);
            await fetch(`${baseUrl}/private-path-two`);
            await fetch(`${baseUrl}/private-method`, { method: "PROPFIND" });

            const text = await fetch(
                `http://127.0.0.1:${app.metricsPort}/metrics`
            ).then((response) => response.text());

            expect(text).toContain(
                'http_request_duration_seconds_count{method="GET",route="__unmatched__",status_code="404"} 2'
            );
            expect(text).toContain(
                'http_request_duration_seconds_count{method="OTHER",route="__unmatched__",status_code="404"} 1'
            );
            expect(text).not.toContain("private-path");
            expect(text).not.toContain("private-method");
            expect(text).not.toContain("PROPFIND");
        });

        it("closes both listeners with an open game stream and tolerates repeated shutdown", async () => {
            const seat = await createSeat();
            const stream = await openStream(seat.code, seat.token);
            const { metricsPort } = app;

            await app.close();
            await app.close();

            const results = await Promise.allSettled([
                fetch(`${baseUrl}/health`),
                fetch(`http://127.0.0.1:${metricsPort}/metrics`),
            ]);

            expect(stream.status).toBe(200);
            expect(results.map((result) => result.status)).toEqual([
                "rejected",
                "rejected",
            ]);
        });
    });

    describe("realtime", () => {
        it("sends a snapshot when the stream opens", async () => {
            const seat = await createSeat();
            const { inbox } = await connectSeat(seat);

            const result = await inbox.next("snapshot");

            expect(result.room).toMatchObject({
                code: seat.code,
                hostId: seat.playerId,
                status: "lobby",
                viewerId: seat.playerId,
            });
        });

        it("streams server-sent events", async () => {
            const seat = await createSeat();

            const result = await openStream(seat.code, seat.token);

            expect(result.headers.get("content-type")).toBe(
                "text/event-stream"
            );
            expect(result.headers.get("access-control-allow-origin")).toBe(
                TEST_ORIGIN
            );
        });

        it("rejects a stream with a bad token", async () => {
            const seat = await createSeat();

            const result = await openStream(seat.code, "nope");

            expect(result.status).toBe(401);
            expect(await result.json()).toEqual({ error: "invalidToken" });
        });

        it("rejects commands with a bad token", async () => {
            const seat = await createSeat();

            const result = await command(seat.code, "nope", {
                type: "startGame",
            });

            expect(result.status).toBe(401);
        });

        it("rejects malformed commands", async () => {
            const seat = await createSeat();

            const result = await command(seat.code, seat.token, {
                type: "nope",
            });

            expect(result.status).toBe(400);
        });

        it("reports command errors", async () => {
            const seat = await createSeat();

            const result = await command(seat.code, seat.token, {
                type: "startGame",
            });

            expect(result.status).toBe(409);
            expect(await result.json()).toEqual({
                error: "notEnoughPlayers",
            });
        });

        it("rate limits commands per seat", async () => {
            const seat = await createSeat();

            const responses = await Promise.all(
                Array.from({ length: 21 }, () =>
                    command(seat.code, seat.token, { type: "startGame" })
                )
            );
            const result = responses.map((response) => response.status);

            expect(result.filter((status) => status === 429)).toHaveLength(1);
        });

        it("tells the lobby when a player joins", async () => {
            const host = await createSeat();
            const { inbox } = await connectSeat(host);

            await inbox.next("snapshot");

            await joinSeat(host.code, "Bob");

            const result = await inbox.next("roomUpdated");

            expect(result.room.seats.map((seat) => seat.name)).toEqual([
                "Alice",
                "Bob",
            ]);
        });

        it("plays a turn and hides the drawn card from the other player", async () => {
            const host = await createSeat();
            const bob = await joinSeat(host.code, "Bob");
            const alice = await connectSeat(host);

            await alice.inbox.next("snapshot");

            const bobClient = await connectSeat(bob);

            await bobClient.inbox.next("snapshot");
            alice.inbox.clear();

            const startResponse = await command(host.code, host.token, {
                type: "startGame",
            });
            const started = await alice.inbox.next("events");
            const handSizes = Object.fromEntries(
                started.room.game?.players.map(({ handSize, id }) => [
                    id,
                    handSize,
                ]) ?? []
            );

            await bobClient.inbox.next("events");

            const current =
                started.room.game?.currentPlayerId === host.playerId
                    ? { mover: alice, moverSeat: host, watcher: bobClient }
                    : { mover: bobClient, moverSeat: bob, watcher: alice };

            await command(host.code, current.moverSeat.token, {
                action: { type: "draw" },
                type: "action",
            });

            const moverEvents = await current.mover.inbox.next("events");
            const watcherEvents = await current.watcher.inbox.next("events");

            expect(startResponse.status).toBe(204);
            expect(started.room.status).toBe("playing");
            expect(first(moverEvents.events)).toHaveProperty("cards");
            expect(first(watcherEvents.events)).not.toHaveProperty("cards");
            expect(moverEvents.room.game?.hand).toHaveLength(
                (handSizes[current.moverSeat.playerId] ?? 0) + 1
            );
        });

        it("restores the game for a reconnecting player", async () => {
            const host = await createSeat();

            await joinSeat(host.code, "Bob");

            const firstClient = await connectSeat(host);

            await firstClient.inbox.next("snapshot");
            await command(host.code, host.token, { type: "startGame" });
            await firstClient.inbox.next("events");
            firstClient.close();

            const second = await connectSeat(host);
            const result = await second.inbox.next("snapshot");

            expect(result.room.status).toBe("playing");
            // More than seven if the round opened with a draw two
            expect(result.room.game?.hand.length).toBeGreaterThanOrEqual(7);
        });

        it("reports which seats are connected", async () => {
            const host = await createSeat();
            const bob = await joinSeat(host.code, "Bob");
            const alice = await connectSeat(host);

            await alice.inbox.next("snapshot");

            const bobClient = await connectSeat(bob);
            const joined = await alice.inbox.next("roomUpdated");

            bobClient.close();

            const left = await alice.inbox.next("roomUpdated");

            expect(joined.room.seats.map((seat) => seat.connected)).toEqual([
                true,
                true,
            ]);
            expect(left.room.seats.map((seat) => seat.connected)).toEqual([
                true,
                false,
            ]);
        });

        it("removes a kicked player and ends their stream", async () => {
            const host = await createSeat();
            const bob = await joinSeat(host.code, "Bob");
            const bobClient = await connectSeat(bob);

            await bobClient.inbox.next("snapshot");

            await command(host.code, host.token, {
                playerId: bob.playerId,
                type: "kick",
            });

            const removed = await bobClient.inbox.next("removed");

            await bobClient.ended;

            expect(removed.reason).toBe("kicked");
        });
    });

    it("releases the API port and background work when metrics startup fails", async () => {
        const occupied = createServer();

        occupied.listen(0, "127.0.0.1");
        await once(occupied, "listening");

        const metricsAddress = occupied.address();

        if (metricsAddress == null || isString(metricsAddress)) {
            throw new Error("No metrics port");
        }

        const reserved = createServer();

        reserved.listen(0, "127.0.0.1");
        await once(reserved, "listening");

        const apiAddress = reserved.address();

        if (apiAddress == null || isString(apiAddress)) {
            throw new Error("No API port");
        }

        await new Promise<void>((resolve) => reserved.close(() => resolve()));

        try {
            const starting = startApp(
                testConfig({
                    metricsPort: metricsAddress.port,
                    port: apiAddress.port,
                })
            );

            await expect(starting).rejects.toMatchObject({
                code: "EADDRINUSE",
            });
            reserved.listen(apiAddress.port, "127.0.0.1");
            await once(reserved, "listening");

            expect(reserved.listening).toBe(true);
        } finally {
            await Promise.all(
                [occupied, reserved].map(
                    (server) =>
                        new Promise<void>((resolve) =>
                            server.close(() => resolve())
                        )
                )
            );
        }
    });
});

type MessageOfType<T extends ServerMessage["type"]> = Extract<
    ServerMessage,
    { type: T }
>;

const createInbox = (response: Response) => {
    const queue: ServerMessage[] = [];
    const waiters: (() => void)[] = [];

    const ended = (async () => {
        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        if (reader === undefined) {
            return;
        }

        for (;;) {
            const { done, value } = await reader.read().catch(() => ({
                done: true as const,
                value: undefined,
            }));

            if (done) {
                return;
            }

            buffer += decoder.decode(value, { stream: true });

            const frames = buffer.split("\n\n");

            buffer = frames.pop() ?? "";

            for (const frame of frames) {
                if (frame.startsWith("data: ")) {
                    queue.push(
                        JSON.parse(
                            frame.slice("data: ".length)
                        ) as ServerMessage
                    );
                }
            }

            waiters.splice(0).forEach((wake) => wake());
        }
    })();

    const next = async <T extends ServerMessage["type"]>(
        type: T
    ): Promise<MessageOfType<T>> => {
        for (;;) {
            const index = queue.findIndex((message) => message.type === type);

            if (index !== -1) {
                return first(queue.splice(index, 1)) as MessageOfType<T>;
            }

            await new Promise<void>((resolve, reject) => {
                const timer = setTimeout(
                    () => reject(new Error(`Timed out waiting for ${type}`)),
                    2000
                );

                waiters.push(() => {
                    clearTimeout(timer);
                    resolve();
                });
            });
        }
    };

    const clear = () => {
        queue.length = 0;
    };

    return { clear, ended, next };
};
