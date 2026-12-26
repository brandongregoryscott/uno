import { useCountdown } from "../use-countdown";
import { useSession } from "../use-session";

const URGENT_SECONDS = 10;

const TurnTimer = () => {
    const deadline = useSession((state) => state.room?.turnDeadline);
    const secondsLeft = useCountdown(deadline);

    if (secondsLeft === undefined) {
        return null;
    }

    const minutes = Math.floor(secondsLeft / 60);
    const seconds = String(secondsLeft % 60).padStart(2, "0");

    return (
        <span
            className={secondsLeft <= URGENT_SECONDS ? "timer urgent" : "timer"}
            role="timer">
            {minutes}:{seconds}
        </span>
    );
};

export { TurnTimer };
