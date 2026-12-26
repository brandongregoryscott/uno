import type { FocusEvent } from "react";
import { useState } from "react";
import { showToast } from "../use-session";
import { Window } from "./window";

type InviteWindowProps = { passwordRequired: boolean };

const COPIED_MS = 1500;

const InviteWindow = (props: InviteWindowProps) => {
    const { passwordRequired } = props;

    const [copied, setCopied] = useState(false);
    const link = window.location.href;

    const handleFocus = (event: FocusEvent<HTMLInputElement>) =>
        event.target.select();

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(link);
        } catch {
            showToast("Can't copy here. Select the link instead.");

            return;
        }

        setCopied(true);

        setTimeout(() => setCopied(false), COPIED_MS);
    };

    return (
        <Window className="invite-window" title="Invite">
            <p>
                {passwordRequired
                    ? "Share the link and secret."
                    : "Anyone with the link can join."}
            </p>
            <div className="invite">
                <input
                    aria-label="Link to this game"
                    onFocus={handleFocus}
                    readOnly={true}
                    value={link}
                />
                <button className="button" onClick={handleCopy} type="button">
                    {copied ? "Copied" : "Copy"}
                </button>
            </div>
        </Window>
    );
};

export { InviteWindow };
