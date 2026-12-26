import {
    ACTION_POINTS,
    HAND_SIZE,
    MAX_PLAYERS,
    MIN_PLAYERS,
    WILD_POINTS,
} from "@uno/engine";
import { useRef } from "react";
import { Dialog } from "./dialog";

const RulesButton = () => {
    const dialogRef = useRef<HTMLDialogElement>(null);

    const handleOpen = () => dialogRef.current?.showModal();

    const handleClose = () => dialogRef.current?.close();

    return (
        <>
            <button className="menu-item" onClick={handleOpen} type="button">
                Rules
            </button>
            <Dialog
                actions={
                    <button
                        className="button default"
                        onClick={handleClose}
                        type="button">
                        OK
                    </button>
                }
                dialogRef={dialogRef}
                title="Rules">
                <p>
                    Be the first to get rid of your cards. The winner of each
                    round scores what everyone else is holding, and the first to
                    the target score wins. {MIN_PLAYERS}–{MAX_PLAYERS} players,{" "}
                    {HAND_SIZE} cards each.
                </p>
                <h3>Your turn</h3>
                <ul>
                    <li>
                        Play a card with the same color, number or symbol as the
                        top card.
                    </li>
                    <li>
                        Or draw a card. If it matches, you can play it right
                        away or keep it. Otherwise your turn is over.
                    </li>
                    <li>
                        If the turn timer runs out, you draw a card and keep it.
                    </li>
                </ul>
                <h3>Special cards</h3>
                <ul>
                    <li>Skip: the next player loses their turn.</li>
                    <li>
                        Reverse: play goes the other way. With two players, it
                        works like a skip.
                    </li>
                    <li>
                        +2: the next player draws 2 cards and loses their turn.
                    </li>
                    <li>Wild: play it on anything and pick the color.</li>
                    <li>
                        Wild +4: pick the color, and the next player draws 4
                        cards and loses their turn. You can only play it when
                        you have no cards of the current color.
                    </li>
                </ul>
                <h3>Uno!</h3>
                <ul>
                    <li>
                        Press Uno! when you play your second-last card. If you
                        forget, anyone can catch you until the next player
                        moves, and you draw 2 cards.
                    </li>
                </ul>
                <h3>Scoring</h3>
                <ul>
                    <li>
                        Number cards are worth their number. Skip, reverse and
                        +2 are {ACTION_POINTS}. Wilds are {WILD_POINTS}.
                    </li>
                </ul>
            </Dialog>
        </>
    );
};

export { RulesButton };
