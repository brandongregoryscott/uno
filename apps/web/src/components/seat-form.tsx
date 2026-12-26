import type { FormEvent, ReactNode } from "react";
import { MAX_NAME_LENGTH, MAX_PASSWORD_LENGTH } from "@uno/protocol";
import { isEmpty } from "lodash-es";
import { useState } from "react";
import { checkSeatForm, focusField } from "../check-seat-form";
import { Logo } from "./logo";
import { TextField } from "./text-field";
import { Window } from "./window";

type SeatFormProps = {
    children?: ReactNode;
    intro: string;
    // Resolves to an error message, or to nothing once the player has a seat
    onSubmit: (values: SeatValues) => Promise<string | undefined>;
    secret: "hidden" | "optional" | "required";
    submitLabel: string;
    submittingLabel: string;
    title: string;
};

type SeatValues = {
    name: string;
    secret?: string;
};

// The window for taking a seat, by creating a game or joining one.
const SeatForm = (props: SeatFormProps) => {
    const {
        children,
        intro,
        onSubmit,
        secret: secretMode,
        submitLabel,
        submittingLabel,
        title,
    } = props;

    const [name, setName] = useState("");
    const [secret, setSecret] = useState("");
    const [error, setError] = useState<string>();
    const [submitting, setSubmitting] = useState(false);

    const handleNameChange = (value: string) => setName(value);

    const handleSecretChange = (value: string) => setSecret(value);

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const invalid = checkSeatForm({
            name,
            secret,
            secretRequired: secretMode === "required",
        });

        if (invalid !== undefined) {
            setError(invalid.message);
            focusField(event.currentTarget, invalid.field);

            return;
        }

        setSubmitting(true);
        setError(undefined);

        const failure = await onSubmit({
            name,
            secret: isEmpty(secret) ? undefined : secret,
        });

        setSubmitting(false);
        setError(failure);
    };

    return (
        <Window active={true} className="form-window" title={title}>
            <form noValidate={true} onSubmit={handleSubmit}>
                <div className="intro">
                    <Logo />
                    <p>{intro}</p>
                </div>
                <TextField
                    label="Your name"
                    maxLength={MAX_NAME_LENGTH}
                    name="name"
                    onChange={handleNameChange}
                    value={name}
                />
                {secretMode !== "hidden" && (
                    <TextField
                        label="Secret"
                        maxLength={MAX_PASSWORD_LENGTH}
                        name="secret"
                        onChange={handleSecretChange}
                        placeholder={
                            secretMode === "optional" ? "Optional" : undefined
                        }
                        value={secret}
                    />
                )}
                {children}
                <div className="form-footer">
                    <p className="error" role="alert">
                        {error}
                    </p>
                    <button
                        className="button"
                        disabled={submitting}
                        type="submit">
                        {submitting ? submittingLabel : submitLabel}
                    </button>
                </div>
            </form>
        </Window>
    );
};

export type { SeatValues };
export { SeatForm };
