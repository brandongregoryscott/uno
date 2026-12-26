# Architecture

| Path                | What it is                                                    |
| ------------------- | ------------------------------------------------------------- |
| `apps/api`          | NestJS server: rooms, timers, rate limits, server-sent events |
| `apps/web`          | React for screens and controls, PixiJS for the cards          |
| `packages/engine`   | Pure rules engine, shared by the server and web app           |
| `packages/protocol` | Zod schemas and types for messages between them               |

The server is authoritative. Clients send actions, the server applies them with the rules engine, and each player gets back events with other players' hidden cards removed. The web app animates from those events.

## Rules

These are the official rules, with no house rules.

- 2–8 players get 7 cards each. Match the top card's color, number or symbol, or play a wild and pick the color.
- If you can't or don't want to play, draw one card. If it matches, you can play it or keep it. Otherwise your turn ends.
- Skip, reverse and +2 work as usual, and a +2 or +4 also costs the next player their turn. With two players, a reverse is a skip.
- A Wild +4 is only allowed when you have no cards of the current color. The server enforces it, so there are no challenges.
- Call Uno when you play your second-last card. If you forget, anyone can catch you until the next player moves, and you draw 2.
- The first card counts as played by the dealer. A Wild +4 is never first, and after a wild the first player can play anything.
- Whoever goes out scores everyone else's cards: numbers at face value, action cards 20, wilds 50. The first to the target score wins.
- When the turn timer runs out, you draw a card and keep it.

## Good to know

- Games are kept in memory, so restarting the API ends them.
- The API uses server-sent events because the tunnel it runs behind broke WebSockets.
- Seat tokens in `localStorage` are a player's only identity. There are no accounts.
- Animations for game events must go on the `timeline` passed to `animate()`, or the next move won't wait for them.
- Bots wait for the cards to land before moving, using the delays in `game-runner.ts`. If animations get longer, those need to grow too.
- Calling and catching Uno are races, so those buttons follow the latest room instead of the one being animated. Bots wait 3 seconds before catching anyone, and sometimes forget to call.
