import { useCountdown } from "../use-countdown";

type NextRoundCountdownProps = { nextRoundAt?: number };

const NextRoundCountdown = (props: NextRoundCountdownProps) => {
    const { nextRoundAt } = props;

    const secondsLeft = useCountdown(nextRoundAt);

    return (
        <p>
            {secondsLeft === undefined
                ? "Next round soon."
                : `Next round in ${secondsLeft}s.`}
        </p>
    );
};

export { NextRoundCountdown };
