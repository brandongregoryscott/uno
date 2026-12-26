import { first, last, range, uniq } from "lodash-es";
import { describe, expect, it } from "vitest";
import type { ActionResult, GameAction, GameState } from "./game-state";
import { applyAction, startNextRound } from "./apply-action";
import { chooseBotAction } from "./choose-bot-action";
import { createGame } from "./create-game";
import { projectView } from "./game-view";
import { buildState } from "./test-utils";

const SETTINGS = { targetScore: 200 };

const PLAYERS = [
    { id: "alice", name: "Alice" },
    { id: "bob", name: "Bob" },
    { id: "cara", name: "Cara" },
];

const SEEDS = range(300);

const FULL_HAND = "Y1a Y2a Y3a Y4a";

const act = (state: GameState, playerId: string, action: GameAction) => {
    const result = applyAction(state, playerId, action);

    if (!result.ok) {
        throw new Error(result.error);
    }

    return result;
};

const play = (cardId: string, color?: "blue" | "green"): GameAction => ({
    cardId,
    color,
    type: "play",
});

const errorOf = (result: ActionResult) =>
    result.ok ? undefined : result.error;

const currentId = (state: GameState) =>
    state.players[state.currentPlayerIndex]?.id;

const handOf = (state: GameState, playerId: string) =>
    state.players
        .find(({ id }) => id === playerId)
        ?.hand.map((card) => card.id);

// Three players, with Alice to play on a red 5
const threePlayers = (
    aliceHand: string,
    rest: {
        deck?: string;
        discard?: string;
    } & Partial<Omit<GameState, "deck" | "discard" | "players">> = {}
) =>
    buildState({
        deck: "G1a G2a G3a G4a G5a G6a",
        players: [
            { hand: aliceHand, id: "alice" },
            { hand: FULL_HAND, id: "bob" },
            { hand: "B1a B2a B3a B4a", id: "cara" },
        ],
        ...rest,
    });

const startWith = (value: string, players = PLAYERS) => {
    for (const seed of SEEDS) {
        const transition = createGame(SETTINGS, players, seed);

        if (first(transition.state.discard)?.value === value) {
            return transition;
        }
    }

    throw new Error(`No seed opens with ${value}`);
};

describe("game", () => {
    describe("createGame", () => {
        it("deals seven cards each and turns one face up", () => {
            const { state } = startWith("5");

            expect(state.players.map(({ hand }) => hand.length)).toEqual([
                7, 7, 7,
            ]);
            expect(state.discard).toHaveLength(1);
            expect(state.deck).toHaveLength(108 - 21 - 1);
            expect(state.currentColor).toBe(first(state.discard)?.color);
            expect(currentId(state)).toBe("alice");
        });

        it("deals the same cards for the same seed", () => {
            expect(createGame(SETTINGS, PLAYERS, 7)).toEqual(
                createGame(SETTINGS, PLAYERS, 7)
            );
        });

        it("never opens with a wild draw four", () => {
            for (const seed of SEEDS) {
                const { state } = createGame(SETTINGS, PLAYERS, seed);

                expect(first(state.discard)?.value).not.toBe("wildDrawFour");
            }
        });

        it("skips the first player when it opens with a skip", () => {
            const { events, state } = startWith("skip");

            expect(currentId(state)).toBe("bob");
            expect(events[1]).toEqual({
                playerId: "alice",
                type: "turnSkipped",
            });
        });

        it("makes the first player draw when it opens with a draw two", () => {
            const { state } = startWith("drawTwo");

            expect(first(state.players)?.hand).toHaveLength(9);
            expect(currentId(state)).toBe("bob");
        });

        it("lets the dealer go first when it opens with a reverse", () => {
            const { state } = startWith("reverse");

            expect(currentId(state)).toBe("cara");
            expect(state.direction).toBe(-1);
        });

        it("lets the dealer go first on a reverse with two players", () => {
            const { state } = startWith("reverse", PLAYERS.slice(0, 2));

            expect(currentId(state)).toBe("bob");
            expect(state.direction).toBe(1);
        });

        it("lets any card be played when it opens with a wild", () => {
            const { state } = startWith("wild");
            const card = first(state.players)?.hand[0];

            expect(state.currentColor).toBeUndefined();
            expect(
                applyAction(state, "alice", {
                    cardId: card?.id ?? "",
                    color: "blue",
                    type: "play",
                }).ok
            ).toBe(true);
        });

        it.each([1, 9])("rejects %i players", (count) => {
            const players = range(count).map((index) => ({
                id: `p${index}`,
                name: `P${index}`,
            }));

            expect(() => createGame(SETTINGS, players, 1)).toThrow(RangeError);
        });

        it.each([0, 150, 600, NaN])(
            "rejects a target score of %d",
            (targetScore) => {
                expect(() => createGame({ targetScore }, PLAYERS, 1)).toThrow(
                    RangeError
                );
            }
        );

        it("rejects duplicate player ids", () => {
            expect(() =>
                createGame(
                    SETTINGS,
                    [
                        { id: "alice", name: "Alice" },
                        { id: "alice", name: "Bob" },
                    ],
                    1
                )
            ).toThrow("unique");
        });
    });

    describe("playing a card", () => {
        it.each([
            ["the same color", "R9a"],
            ["the same number", "B5a"],
        ])("accepts %s", (_reason, cardId) => {
            const { events, state } = act(
                threePlayers(`${cardId} G1b G2b`),
                "alice",
                play(cardId)
            );

            expect(last(state.discard)?.id).toBe(cardId);
            expect(state.currentColor).toBe(last(state.discard)?.color);
            expect(currentId(state)).toBe("bob");
            expect(events).toHaveLength(1);
        });

        it("matches an action card on another color", () => {
            const state = threePlayers("BSa G1b G2b", { discard: "RSa" });

            expect(applyAction(state, "alice", play("BSa")).ok).toBe(true);
        });

        it.each([
            ["cardNotPlayable", play("B9a")],
            ["cardNotInHand", play("R1a")],
            ["colorRequired", play("WWa")],
            ["wrongTurnStage", { type: "pass" }],
        ] as const)("rejects it with %s", (error, action) => {
            const state = threePlayers("B9a WWa G1b");

            expect(errorOf(applyAction(state, "alice", action))).toBe(error);
        });

        it("rejects players out of turn and unknown players", () => {
            const state = threePlayers("R9a G1b G2b");

            expect(errorOf(applyAction(state, "bob", play("Y1a")))).toBe(
                "notYourTurn"
            );
            expect(errorOf(applyAction(state, "zed", play("Y1a")))).toBe(
                "unknownPlayer"
            );
        });

        it("doesn't change the state it was given", () => {
            const state = threePlayers("RDa G1b G2b");
            const before = structuredClone(state);

            act(state, "alice", play("RDa"));

            expect(state).toEqual(before);
        });
    });

    describe("action cards", () => {
        it("skips the next player", () => {
            const { state } = act(
                threePlayers("RSa G1b G2b"),
                "alice",
                play("RSa")
            );

            expect(currentId(state)).toBe("cara");
        });

        it("reverses the direction", () => {
            const { state } = act(
                threePlayers("RRa G1b G2b"),
                "alice",
                play("RRa")
            );

            expect(state.direction).toBe(-1);
            expect(currentId(state)).toBe("cara");
        });

        it("treats a reverse as a skip with two players", () => {
            const before = buildState({
                players: [
                    { hand: "RRa G1b G2b", id: "alice" },
                    { hand: FULL_HAND, id: "bob" },
                ],
            });
            const { state } = act(before, "alice", play("RRa"));

            expect(currentId(state)).toBe("alice");
            expect(state.direction).toBe(1);
            expect(state.turn).toBeGreaterThan(before.turn);
        });

        it("makes the next player draw two and lose their turn", () => {
            const { events, state } = act(
                threePlayers("RDa G1b G2b"),
                "alice",
                play("RDa")
            );

            expect(handOf(state, "bob")).toHaveLength(6);
            expect(currentId(state)).toBe("cara");
            expect(events.map(({ type }) => type)).toEqual([
                "cardPlayed",
                "cardsDrawn",
            ]);
        });

        it("changes the color with a wild", () => {
            const { state } = act(
                threePlayers("WWa R1b G2b"),
                "alice",
                play("WWa", "blue")
            );

            expect(state.currentColor).toBe("blue");
            expect(currentId(state)).toBe("bob");
        });

        it("makes the next player draw four", () => {
            const { state } = act(
                threePlayers("WFa B9a G2b"),
                "alice",
                play("WFa", "green")
            );

            expect(handOf(state, "bob")).toHaveLength(8);
            expect(state.currentColor).toBe("green");
            expect(currentId(state)).toBe("cara");
        });

        it("only allows a wild draw four without the current color", () => {
            // The green 5 matches the number, which doesn't matter
            expect(
                applyAction(
                    threePlayers("WFa G5b B1b"),
                    "alice",
                    play("WFa", "blue")
                ).ok
            ).toBe(true);
            expect(
                errorOf(
                    applyAction(
                        threePlayers("WFa R1b B1b"),
                        "alice",
                        play("WFa", "blue")
                    )
                )
            ).toBe("cardNotPlayable");
        });

        it("ignores a color picked for a card that isn't wild", () => {
            const { state } = act(
                threePlayers("R9a G1b G2b"),
                "alice",
                play("R9a", "blue")
            );

            expect(state.currentColor).toBe("red");
        });
    });

    describe("drawing", () => {
        it("ends the turn when the drawn card doesn't match", () => {
            const { state } = act(threePlayers("B9a B8a B7a"), "alice", {
                type: "draw",
            });

            expect(handOf(state, "alice")).toHaveLength(4);
            expect(currentId(state)).toBe("bob");
            expect(state.turnStage).toBe("play");
        });

        it("lets a matching drawn card be played or kept", () => {
            const { state } = act(
                threePlayers("R9a B8a B7a", { deck: "R1a G1a" }),
                "alice",
                { type: "draw" }
            );

            expect(currentId(state)).toBe("alice");
            expect(state.drawnCardId).toBe("R1a");
            expect(currentId(act(state, "alice", { type: "pass" }).state)).toBe(
                "bob"
            );
            expect(
                last(act(state, "alice", play("R1a")).state.discard)?.id
            ).toBe("R1a");
            expect(errorOf(applyAction(state, "alice", play("R9a")))).toBe(
                "mustPlayDrawnCard"
            );
            expect(errorOf(applyAction(state, "alice", { type: "draw" }))).toBe(
                "wrongTurnStage"
            );
        });

        it("reshuffles the discard pile when the deck runs out", () => {
            const { events, state } = act(
                threePlayers("RDa G1b G2b", {
                    deck: "G9a",
                    discard: "R1a R2a R3a R5a",
                }),
                "alice",
                play("RDa")
            );

            expect(handOf(state, "bob")).toHaveLength(6);
            expect(state.discard.map(({ id }) => id)).toEqual(["RDa"]);
            expect(state.deck).toHaveLength(3);
            expect(events.map(({ type }) => type)).toEqual([
                "cardPlayed",
                "cardsDrawn",
                "deckReshuffled",
                "cardsDrawn",
            ]);
        });

        it("passes the turn when there is nothing left to draw", () => {
            const { events, state } = act(
                threePlayers("B9a B8a B7a", { deck: "" }),
                "alice",
                { type: "draw" }
            );

            expect(handOf(state, "alice")).toHaveLength(3);
            expect(currentId(state)).toBe("bob");
            expect(events).toEqual([]);
        });
    });

    describe("running out of time", () => {
        it("draws a card and keeps it, even if it matches", () => {
            const { state } = act(
                threePlayers("R9a B8a B7a", { deck: "R1a G1a" }),
                "alice",
                { type: "timeout" }
            );

            expect(handOf(state, "alice")).toContain("R1a");
            expect(currentId(state)).toBe("bob");
            expect(state.drawnCardId).toBeUndefined();
        });

        it("keeps a card that was already drawn", () => {
            const { state } = act(
                threePlayers("R9a B8a", {
                    drawnCardId: "R9a",
                    turnStage: "drawn",
                }),
                "alice",
                { type: "timeout" }
            );

            expect(handOf(state, "alice")).toHaveLength(2);
            expect(currentId(state)).toBe("bob");
        });
    });

    describe("calling Uno", () => {
        const catchAlice: GameAction = { playerId: "alice", type: "catchUno" };

        it("is safe to go down to one card after calling", () => {
            const called = act(threePlayers("R9a B8a"), "alice", {
                type: "callUno",
            }).state;
            const { state } = act(called, "alice", play("R9a"));

            expect(state.unoTargetId).toBeUndefined();
            expect(errorOf(applyAction(state, "bob", catchAlice))).toBe(
                "cannotCatch"
            );
        });

        it("lets anyone catch a player who forgot, for two cards", () => {
            const forgot = act(threePlayers("R9a B8a"), "alice", play("R9a"));
            const { state } = act(forgot.state, "cara", catchAlice);

            expect(handOf(state, "alice")).toHaveLength(3);
            expect(currentId(state)).toBe("bob");
            expect(errorOf(applyAction(state, "bob", catchAlice))).toBe(
                "cannotCatch"
            );
        });

        it("can still be called late, before anyone notices", () => {
            const forgot = act(threePlayers("R9a B8a"), "alice", play("R9a"));
            const { state } = act(forgot.state, "alice", { type: "callUno" });

            expect(errorOf(applyAction(state, "bob", catchAlice))).toBe(
                "cannotCatch"
            );
        });

        it("is too late to catch once the next player moves", () => {
            const forgot = act(threePlayers("R9a B8a"), "alice", play("R9a"));
            const { state } = act(forgot.state, "bob", { type: "draw" });

            expect(errorOf(applyAction(state, "cara", catchAlice))).toBe(
                "cannotCatch"
            );
        });

        it("doesn't let players catch themselves", () => {
            const { state } = act(
                threePlayers("R9a B8a"),
                "alice",
                play("R9a")
            );

            expect(errorOf(applyAction(state, "alice", catchAlice))).toBe(
                "cannotCatch"
            );
        });

        it.each([
            ["with more than two cards", "R9a B8a B7a"],
            ["with nothing to play", "B9a B8a"],
        ])("can't be called %s", (_reason, hand) => {
            expect(
                errorOf(
                    applyAction(threePlayers(hand), "alice", {
                        type: "callUno",
                    })
                )
            ).toBe("cannotCallUno");
        });

        it("has to be called again after drawing", () => {
            const called = act(
                threePlayers("R9a B8a", { deck: "R1a G1a" }),
                "alice",
                { type: "callUno" }
            ).state;
            const { state } = act(called, "alice", { type: "draw" });

            expect(state.unoCallerId).toBeUndefined();
        });
    });

    describe("ending a round", () => {
        it("scores everyone's leftover cards for the winner", () => {
            const { state } = act(threePlayers("R9a"), "alice", play("R9a"));

            // Bob and Cara each hold 1, 2, 3 and 4
            expect(state.lastRoundResult).toMatchObject({
                cardTotals: { alice: 0, bob: 10, cara: 10 },
                points: 20,
                winnerId: "alice",
            });
            expect(first(state.players)?.score).toBe(20);
            expect(state.phase).toBe("roundOver");
        });

        it("counts the cards the last play makes someone draw", () => {
            const { state } = act(
                threePlayers("RDa", { deck: "G9a WWa" }),
                "alice",
                play("RDa")
            );

            expect(state.lastRoundResult?.cardTotals).toMatchObject({
                bob: 10 + 9 + 50,
            });
        });

        it("ends the game at the target score", () => {
            const before = threePlayers("R9a");
            const [alice] = before.players;

            if (alice !== undefined) {
                alice.score = 180;
            }

            const { events, state } = act(before, "alice", play("R9a"));

            expect(state.phase).toBe("gameOver");
            expect(state.winnerId).toBe("alice");
            expect(last(events)).toEqual({
                type: "gameEnded",
                winnerId: "alice",
            });
            expect(errorOf(startNextRound(state))).toBe("gameOver");
            expect(errorOf(applyAction(state, "bob", { type: "draw" }))).toBe(
                "gameOver"
            );
        });

        it("deals the next round from the next dealer and keeps scores", () => {
            const over = act(threePlayers("R9a"), "alice", play("R9a")).state;
            const result = startNextRound(over);

            expect(errorOf(applyAction(over, "bob", { type: "draw" }))).toBe(
                "roundNotInProgress"
            );
            expect(result.ok && result.state).toMatchObject({
                dealerIndex: 0,
                phase: "playing",
                round: 2,
            });
            expect(result.ok && first(result.state.players)?.score).toBe(20);
        });

        it("doesn't start a round while one is going", () => {
            expect(errorOf(startNextRound(threePlayers("R9a")))).toBe(
                "roundInProgress"
            );
        });
    });

    it.each(range(2, 9))(
        "keeps every card in play through whole games with %i bots",
        (count) => {
            const players = range(count).map((index) => ({
                id: `p${index}`,
                name: `P${index}`,
            }));

            for (const seed of range(10)) {
                let { state } = createGame(SETTINGS, players, seed);
                let steps = 0;

                while (state.phase !== "gameOver") {
                    const result = step(state, steps);

                    expect(result.ok, errorOf(result)).toBe(true);
                    state = result.ok ? result.state : state;

                    const ids = [
                        ...state.deck,
                        ...state.discard,
                        ...state.players.flatMap(({ hand }) => hand),
                    ].map(({ id }) => id);

                    expect(ids).toHaveLength(108);
                    expect(uniq(ids)).toHaveLength(108);

                    steps += 1;
                    expect(steps).toBeLessThan(10_000);
                }
            }
        }
    );
});

// Whoever can act does, with every fifth move forgetting to call Uno.
const step = (state: GameState, steps: number): ActionResult => {
    if (state.phase === "roundOver") {
        return startNextRound(state);
    }

    for (const { id } of state.players) {
        const action = chooseBotAction(projectView(state, id), {
            forgetsUno: steps % 5 === 0,
        });

        if (action !== undefined) {
            return applyAction(state, id, action);
        }
    }

    throw new Error("Nobody can move");
};
