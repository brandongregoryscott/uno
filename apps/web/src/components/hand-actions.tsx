import type { Card } from "@uno/engine";
import { isWild } from "@uno/engine";
import { isEmpty } from "lodash-es";
import type { TableControls } from "../get-controls";
import type { UnoMove } from "../get-uno-move";
import { TableActions } from "../table-actions";
import { ColorPicker } from "./color-picker";
import { MiniCard } from "./mini-card";

type HandActionsProps = {
    controls: TableControls;
    // The viewer has drawn a card they can play or keep
    drawn: boolean;
    selected?: Card;
    unoMove?: UnoMove;
};

const HandActions = (props: HandActionsProps) => {
    const { controls, drawn, selected, unoMove } = props;

    return (
        <div className="hand-actions">
            {controls.isMyTurn && (
                <>
                    {selected !== undefined && isWild(selected) ? (
                        <ColorPicker disabled={!controls.canPlay} />
                    ) : (
                        <button
                            className="button"
                            disabled={
                                !controls.canPlay || selected === undefined
                            }
                            onClick={handlePlay}
                            type="button">
                            {selected === undefined ? (
                                hint(controls)
                            ) : (
                                <>
                                    Play <MiniCard card={selected} />
                                </>
                            )}
                        </button>
                    )}
                    {drawn ? (
                        <button
                            className="button"
                            disabled={!controls.canPass}
                            onClick={handleKeep}
                            type="button">
                            Keep
                        </button>
                    ) : (
                        <button
                            className="button"
                            disabled={!controls.canDraw}
                            onClick={handleDraw}
                            type="button">
                            Draw
                        </button>
                    )}
                </>
            )}
            {unoMove !== undefined && (
                <button
                    className="button default"
                    onClick={handleUno}
                    type="button">
                    {unoMove.type === "callUno" ? "Uno!" : "Catch!"}
                </button>
            )}
        </div>
    );
};

const hint = (controls: TableControls) =>
    isEmpty(controls.playableIds) ? "No match" : "Pick a card";

const handleDraw = () => TableActions.tapDeck();

const handleKeep = () => TableActions.pass();

const handlePlay = () => TableActions.playSelected();

const handleUno = () => TableActions.unoMove();

export { HandActions };
