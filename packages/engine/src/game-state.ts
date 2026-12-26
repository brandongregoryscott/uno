import type { Card, Color } from "./card";

type PlayerConfig = {
    id: string;
    name: string;
};

type GameSettings = {
    targetScore: number;
};

type PlayerState = {
    hand: Card[];
    id: string;
    name: string;
    score: number;
};

// 1 follows the seating order, and -1 goes against it
type Direction = -1 | 1;

type DrawReason = "caught" | "drawTwo" | "turn" | "wildDrawFour";

type TurnStage = "drawn" | "play";

type GamePhase = "gameOver" | "playing" | "roundOver";

type RoundResult = {
    // What each player's leftover cards were worth
    cardTotals: Record<string, number>;
    hands: Record<string, Card[]>;
    points: number;
    winnerId: string;
};

type GameState = {
    // Left out when the round opened with a wild and any color goes
    currentColor?: Color;
    currentPlayerIndex: number;
    dealerIndex: number;
    deck: Card[];
    direction: Direction;
    discard: Card[];
    drawnCardId?: string;
    lastRoundResult?: RoundResult;
    phase: GamePhase;
    players: PlayerState[];
    rngState: number;
    round: number;
    settings: GameSettings;
    // Counts up with every turn, since a skip can give a player two in a row
    turn: number;
    turnStage: TurnStage;
    // Called Uno before playing their second-last card
    unoCallerId?: string;
    // Has one card and forgot to call Uno, so they can be caught
    unoTargetId?: string;
    winnerId?: string;
};

type CallUnoAction = {
    type: "callUno";
};

type CatchUnoAction = {
    playerId: string;
    type: "catchUno";
};

type DrawAction = {
    type: "draw";
};

type PassAction = {
    type: "pass";
};

type PlayAction = {
    cardId: string;
    // Required for wild cards
    color?: Color;
    type: "play";
};

type TimeoutAction = {
    type: "timeout";
};

type GameAction =
    | CallUnoAction
    | CatchUnoAction
    | DrawAction
    | PassAction
    | PlayAction
    | TimeoutAction;

type RoundStartedEvent = {
    dealerId: string;
    discardTop: Card;
    hands: Record<string, Card[]>;
    round: number;
    type: "roundStarted";
};

type CardPlayedEvent = {
    card: Card;
    // The color to match next, which a wild card's player picks
    color?: Color;
    playerId: string;
    type: "cardPlayed";
};

type CardsDrawnEvent = {
    cards: Card[];
    count: number;
    playerId: string;
    reason: DrawReason;
    type: "cardsDrawn";
};

type DeckReshuffledEvent = {
    deckSize: number;
    type: "deckReshuffled";
};

type DirectionReversedEvent = {
    direction: Direction;
    type: "directionReversed";
};

type PassedEvent = {
    playerId: string;
    type: "passed";
};

type TurnSkippedEvent = {
    playerId: string;
    type: "turnSkipped";
};

type TurnTimedOutEvent = {
    playerId: string;
    type: "turnTimedOut";
};

type UnoCalledEvent = {
    playerId: string;
    type: "unoCalled";
};

type UnoCaughtEvent = {
    catcherId: string;
    playerId: string;
    type: "unoCaught";
};

type RoundEndedEvent = {
    result: RoundResult;
    type: "roundEnded";
};

type GameEndedEvent = {
    type: "gameEnded";
    winnerId: string;
};

type GameEvent =
    | CardPlayedEvent
    | CardsDrawnEvent
    | DeckReshuffledEvent
    | DirectionReversedEvent
    | GameEndedEvent
    | PassedEvent
    | RoundEndedEvent
    | RoundStartedEvent
    | TurnSkippedEvent
    | TurnTimedOutEvent
    | UnoCalledEvent
    | UnoCaughtEvent;

type ActionErrorCode =
    | "cannotCallUno"
    | "cannotCatch"
    | "cardNotInHand"
    | "cardNotPlayable"
    | "colorRequired"
    | "gameOver"
    | "mustPlayDrawnCard"
    | "notYourTurn"
    | "roundInProgress"
    | "roundNotInProgress"
    | "unknownPlayer"
    | "wrongTurnStage";

type Transition = {
    events: GameEvent[];
    state: GameState;
};

type ActionSuccess = {
    ok: true;
} & Transition;

type ActionFailure = {
    error: ActionErrorCode;
    ok: false;
};

type ActionResult = ActionFailure | ActionSuccess;

export type {
    ActionErrorCode,
    ActionFailure,
    ActionResult,
    ActionSuccess,
    CallUnoAction,
    CardPlayedEvent,
    CardsDrawnEvent,
    CatchUnoAction,
    DeckReshuffledEvent,
    Direction,
    DirectionReversedEvent,
    DrawAction,
    DrawReason,
    GameAction,
    GameEndedEvent,
    GameEvent,
    GamePhase,
    GameSettings,
    GameState,
    PassAction,
    PassedEvent,
    PlayAction,
    PlayerConfig,
    PlayerState,
    RoundEndedEvent,
    RoundResult,
    RoundStartedEvent,
    TimeoutAction,
    Transition,
    TurnSkippedEvent,
    TurnStage,
    TurnTimedOutEvent,
    UnoCalledEvent,
    UnoCaughtEvent,
};
