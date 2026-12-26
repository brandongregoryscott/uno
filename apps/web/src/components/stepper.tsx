type StepperProps = {
    label: string;
    // Left out at the end of the range
    onDecrease?: () => void;
    onIncrease?: () => void;
    value: string;
};

const Stepper = (props: StepperProps) => {
    const { label, value } = props;

    const canDecrease = props.onDecrease !== undefined;
    const canIncrease = props.onIncrease !== undefined;

    return (
        <div aria-label={label} className="stepper" role="group">
            <button
                aria-label="Less"
                className="button"
                disabled={!canDecrease}
                onClick={props.onDecrease}
                type="button">
                -
            </button>
            <output>{value}</output>
            <button
                aria-label="More"
                className="button"
                disabled={!canIncrease}
                onClick={props.onIncrease}
                type="button">
                +
            </button>
        </div>
    );
};

export { Stepper };
