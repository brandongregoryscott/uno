import type { ReactNode } from "react";
import { Page } from "./page";
import { Window } from "./window";

type MessagePageProps = {
    children?: ReactNode;
    message: string;
    title: string;
};

// A page with nothing to fill in: connecting, full, started, ended and so on.
const MessagePage = (props: MessagePageProps) => {
    const { children, message, title } = props;

    return (
        <Page>
            <Window active={true} className="dialog-window" title={title}>
                <p role="status">{message}</p>
                {children !== undefined && (
                    <div className="dialog-actions">{children}</div>
                )}
            </Window>
        </Page>
    );
};

export { MessagePage };
