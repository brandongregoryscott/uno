import type { EventView } from "@uno/engine";
import type { RoomView } from "@uno/protocol";
import { HAND_SIZE } from "@uno/engine";
import { COLOR_NAMES } from "./color-values";
import { formatCard } from "./format-card";

// One line for the latest move in a batch, until the next move replaces it.
const describeMoves = (
    events: readonly EventView[],
    room: RoomView
): string | undefined =>
    events
        .map((event) => describeMove(event, room))
        .findLast((text) => text !== undefined);

const describeMove = (event: EventView, room: RoomView): string | undefined => {
    switch (event.type) {
        case "cardPlayed": {
            const { card, color, playerId } = event;
            const play = `${subject(room, playerId, "play")} ${formatCard(card)}`;

            return card.color === undefined && color !== undefined
                ? `${play}. It's ${COLOR_NAMES[color].toLowerCase()} now.`
                : `${play}.`;
        }

        case "cardsDrawn": {
            // The catch says it all
            if (event.reason === "caught") {
                return undefined;
            }

            const [card] = event.cards ?? [];

            return card !== undefined && event.count === 1
                ? `You drew ${formatCard(card)}.`
                : `${subject(room, event.playerId, "draw")} ${event.count === 1 ? "a card" : `${event.count} cards`}.`;
        }

        case "passed":
            return `${subject(room, event.playerId, "keep")} the card.`;
        case "roundStarted":
            return `Round ${event.round}. ${HAND_SIZE} cards each.`;
        case "turnSkipped":
            return event.playerId === room.viewerId
                ? "You're skipped."
                : `${playerName(room, event.playerId)} is skipped.`;
        case "unoCalled":
            return `${subject(room, event.playerId, "call")} Uno!`;
        case "unoCaught":
            return `${subject(room, event.catcherId, "catch", "catches")} ${
                event.playerId === room.viewerId
                    ? "you"
                    : playerName(room, event.playerId)
            }! That's 2 more cards.`;
        default:
            return undefined;
    }
};

const subject = (
    room: RoomView,
    playerId: string,
    verb: string,
    othersVerb = `${verb}s`
) =>
    playerId === room.viewerId
        ? `You ${verb}`
        : `${playerName(room, playerId)} ${othersVerb}`;

const playerName = (room: RoomView, playerId: string): string =>
    room.game?.players.find((player) => player.id === playerId)?.name ??
    "Someone";

export { describeMoves };
