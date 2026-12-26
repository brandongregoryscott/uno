import type { ChangeEvent, ComponentProps } from "react";

type TextFieldProps = {
    label: string;
    name: string;
    onChange: (value: string) => void;
    value: string;
} & Omit<ComponentProps<"input">, "name" | "onChange" | "value">;

// Password managers ignore autoComplete="off", so each needs its own opt-out:
// 1Password, Bitwarden and LastPass.
const NO_AUTOFILL = {
    autoComplete: "off",
    "data-1p-ignore": true,
    "data-bwignore": true,
    "data-lpignore": "true",
};

const TextField = (props: TextFieldProps) => {
    const { label, onChange, ...input } = props;

    const handleChange = (event: ChangeEvent<HTMLInputElement>) =>
        onChange(event.target.value);

    return (
        <label className="field">
            <span>{label}</span>
            <input {...NO_AUTOFILL} {...input} onChange={handleChange} />
        </label>
    );
};

export { TextField };
