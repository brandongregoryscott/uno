import { useEffect, useRef } from "react";
import type { TableHandle } from "../table/create-table";
import { createTable } from "../table/create-table";

const TableCanvas = () => {
    const hostRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const host = hostRef.current;
        let handle: TableHandle | undefined;
        let cancelled = false;

        if (host === null) {
            return;
        }

        void createTable(host).then((created) => {
            if (cancelled) {
                created.destroy();

                return;
            }

            handle = created;
        });

        return () => {
            cancelled = true;
            handle?.destroy();
        };
    }, []);

    return <div className="table-canvas" ref={hostRef} />;
};

export { TableCanvas };
