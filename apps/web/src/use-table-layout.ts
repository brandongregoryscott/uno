import type { RefObject } from "react";
import { isEmpty } from "lodash-es";
import { useLayoutEffect, useMemo, useState } from "react";
import type { TableLayout } from "./table/table-layout";
import { readSafeArea } from "./table/read-safe-area";
import { computeLayout } from "./table/table-layout";

type Screen = Parameters<typeof computeLayout>[0];

// The same layout the canvas uses, so the windows line up with the cards.
const useTableLayout = (
    hostRef: RefObject<HTMLElement | null>,
    playerIds: readonly string[],
    viewerId: string
): TableLayout | undefined => {
    const [screen, setScreen] = useState<Screen>();
    const seating = playerIds.join();

    useLayoutEffect(() => {
        const host = hostRef.current;

        if (host === null) {
            return;
        }

        const measure = () =>
            setScreen({
                density: window.devicePixelRatio,
                height: host.clientHeight,
                insets: readSafeArea(),
                width: host.clientWidth,
            });

        const observer = new ResizeObserver(measure);

        measure();
        observer.observe(host);

        return () => observer.disconnect();
    }, [hostRef]);

    return useMemo(
        () =>
            screen === undefined || isEmpty(seating)
                ? undefined
                : computeLayout(screen, seating.split(","), viewerId),
        [screen, seating, viewerId]
    );
};

export { useTableLayout };
