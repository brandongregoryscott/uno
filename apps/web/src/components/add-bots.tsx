import { useState } from "react";
import { sendClientMessage } from "../game-connection";
import { Stepper } from "./stepper";

type AddBotsProps = { openSeats: number };

const AddBots = (props: AddBotsProps) => {
    const { openSeats } = props;

    const [wanted, setWanted] = useState(1);
    const count = Math.min(wanted, openSeats);

    if (openSeats === 0) {
        return <p className="add-bots">The table is full.</p>;
    }

    const handleDecrease = count > 1 ? () => setWanted(count - 1) : undefined;

    const handleIncrease =
        count < openSeats ? () => setWanted(count + 1) : undefined;

    const handleAdd = () => sendClientMessage({ count, type: "addBots" });

    return (
        <div className="add-bots">
            <Stepper
                label="Bots to add"
                onDecrease={handleDecrease}
                onIncrease={handleIncrease}
                value={count === 1 ? "1 bot" : `${count} bots`}
            />
            <button className="button" onClick={handleAdd} type="button">
                Add
            </button>
        </div>
    );
};

export { AddBots };
