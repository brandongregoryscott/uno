import { MIN_PASSWORD_LENGTH } from "@uno/protocol";
import { isEmpty } from "lodash-es";

type SeatFormValues = {
    name: string;
    secret: string;
    secretRequired: boolean;
};

type SeatFormError = {
    field: "name" | "secret";
    message: string;
};

// What's wrong with the create or join form, if anything.
const checkSeatForm = (values: SeatFormValues): SeatFormError | undefined => {
    const { name, secret, secretRequired } = values;

    if (isEmpty(name.trim())) {
        return { field: "name", message: "Enter your name." };
    }

    if (isEmpty(secret)) {
        return secretRequired
            ? { field: "secret", message: "Enter the secret." }
            : undefined;
    }

    return secret.length < MIN_PASSWORD_LENGTH
        ? {
              field: "secret",
              message: `Secrets have at least ${MIN_PASSWORD_LENGTH} characters.`,
          }
        : undefined;
};

const focusField = (form: HTMLFormElement, field: SeatFormError["field"]) =>
    form.querySelector<HTMLInputElement>(`[name="${field}"]`)?.focus();

export { checkSeatForm, focusField };
