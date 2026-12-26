import type { MouseEvent, ReactNode, RefObject } from "react";
import { useId } from "react";

type DialogProps = {
    actions: ReactNode;
    children: ReactNode;
    dialogRef: RefObject<HTMLDialogElement | null>;
    title: string;
};

const Dialog = (props: DialogProps) => {
    const { actions, children, dialogRef, title } = props;

    const titleId = useId();

    // Clicks on the backdrop land on the dialog itself, not its content
    const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
        if (event.target === event.currentTarget) {
            event.currentTarget.close();
        }
    };

    return (
        <dialog
            aria-labelledby={titleId}
            className="dialog"
            onClick={handleBackdropClick}
            ref={dialogRef}>
            <div className="window active dialog-window">
                <header className="window-bar">
                    <h2 id={titleId}>{title}</h2>
                </header>
                <div className="window-body">
                    <div className="dialog-text">{children}</div>
                    <div className="dialog-actions">{actions}</div>
                </div>
            </div>
        </dialog>
    );
};

export { Dialog };
