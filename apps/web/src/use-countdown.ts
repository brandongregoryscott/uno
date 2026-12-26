import { useEffect, useState } from "react";
import { useSession } from "./use-session";

const TICK_MS = 250;

const useCountdown = (deadline: number | undefined): number | undefined => {
    const clockOffsetMs = useSession((state) => state.clockOffsetMs);
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        if (deadline === undefined) {
            return;
        }

        const interval = setInterval(() => setNow(Date.now()), TICK_MS);

        return () => clearInterval(interval);
    }, [deadline]);

    if (deadline === undefined) {
        return undefined;
    }

    return Math.max(0, Math.ceil((deadline - (now + clockOffsetMs)) / 1000));
};

export { useCountdown };
