import { Stepper } from "./stepper";

type SettingRowProps<Value> = {
    format: (value: Value) => string;
    label: string;
    onChange?: (value: Value) => void;
    options: readonly Value[];
    value: Value;
};

const SettingRow = <Value,>(props: SettingRowProps<Value>) => {
    const { format, label, onChange, options, value } = props;

    const index = options.indexOf(value);
    const previous = options[index - 1];
    const next = options[index + 1];

    const handleDecrease =
        onChange === undefined || previous === undefined
            ? undefined
            : () => onChange(previous);

    const handleIncrease =
        onChange === undefined || next === undefined
            ? undefined
            : () => onChange(next);

    return (
        <div className="setting">
            <span>{label}</span>
            {onChange === undefined ? (
                <span>{format(value)}</span>
            ) : (
                <Stepper
                    label={label}
                    onDecrease={handleDecrease}
                    onIncrease={handleIncrease}
                    value={format(value)}
                />
            )}
        </div>
    );
};

export { SettingRow };
