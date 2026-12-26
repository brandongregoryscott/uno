import { useEffect, useState } from "react";
import { useSession } from "../use-session";

const TOAST_MS = 2500;

const Toast = () => {
    const toast = useSession((state) => state.toast);
    const [hiddenId, setHiddenId] = useState<number>();

    useEffect(() => {
        if (toast === undefined) {
            return;
        }

        const timeout = setTimeout(() => setHiddenId(toast.id), TOAST_MS);

        return () => clearTimeout(timeout);
    }, [toast]);

    if (toast === undefined || toast.id === hiddenId) {
        return null;
    }

    return (
        <div className="toast" role="status">
            {toast.message}
        </div>
    );
};

export { Toast };
