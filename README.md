<h1 align="center">Uno</h1>

<p align="center">
    <a href="https://github.com/brandongregoryscott/uno/actions">
        <img alt="CI" src="https://github.com/brandongregoryscott/uno/actions/workflows/ci.generated.yml/badge.svg">
    </a>
    <a href="https://github.com/prettier/prettier">
        <img alt="code style: prettier" src="https://img.shields.io/badge/code_style-prettier-ff69b4.svg?style=flat-square"/>
    </a>
    <a href="http://www.typescriptlang.org/">
        <img alt="TypeScript" src="https://img.shields.io/badge/%3C%2F%3E-TypeScript-%230074c1.svg"/>
    </a>
</p>

Multiplayer web version of the card game Uno.

## Quick Start

Play at [uno.brandonscott.me](https://uno.brandonscott.me). Create a game and share the link with friends, or fill the table with bots. There are no accounts.

## How it works

The NestJS API runs the games and streams each move to the players. The web app is built with React, with a PixiJS canvas for the table.

See [`docs/architecture.md`](docs/architecture.md) for the rules and how it all fits together.

## Development

Ensure you have `nvm` installed to easily manage Node versions.

```sh
nvm use
npm ci
```

Start the API and the web app in two terminals:

```sh
npm run dev --workspace=@uno/api
npm run dev --workspace=@uno/web
```

Open [localhost:3637](http://localhost:3637) for the app. To join as a second player, open the share link in a private window.

## Issues

If you find a bug, feel free to [open up an issue](https://github.com/brandongregoryscott/uno/issues/new) and try to describe it in detail with reproduction steps if possible.
