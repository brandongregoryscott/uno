import type { RoomView } from "@uno/protocol";
import { useRef } from "react";
import { useLocation } from "wouter";
import { Dialog } from "./dialog";

type LeaveButtonProps = {
    room: RoomView;
};

// Players can't give up their seat during a game, so this only closes the table.
const LeaveButton = (props: LeaveButtonProps) => {
    const { room } = props;

    const dialogRef = useRef<HTMLDialogElement>(null);
    const [, navigate] = useLocation();

    const handleOpen = () => dialogRef.current?.showModal();

    const handleStay = () => dialogRef.current?.close();

    const handleLeave = () => navigate("/");

    return (
        <>
            <button className="menu-item" onClick={handleOpen} type="button">
                Leave
            </button>
            <Dialog
                actions={
                    <>
                        <button
                            className="button"
                            onClick={handleStay}
                            type="button">
                            Stay
                        </button>
                        <button
                            className="button default"
                            onClick={handleLeave}
                            type="button">
                            Leave
                        </button>
                    </>
                }
                dialogRef={dialogRef}
                title="Leave game?">
                <p>
                    You keep your seat. Open the same link in this browser to
                    come back.
                </p>
                <p>
                    {room.settings.turnTimerSeconds === null
                        ? "There's no turn timer, so everyone waits for you on your turn."
                        : "Your turns are played for you when the timer runs out."}
                </p>
            </Dialog>
        </>
    );
};

export { LeaveButton };
