import type { TableScene } from "./table-scene";
import { describeMoves } from "../describe-moves";
import {
    announceMove,
    completeBatch,
    setAnimating,
    skipBacklog,
    useSession,
} from "../use-session";

const MAX_BACKLOG = 4;

const connectTableScene = (scene: TableScene) => {
    let generation = 0;
    let playing = false;

    const pump = () => {
        if (playing) {
            return;
        }

        const state = useSession.getState();
        const [batch] = state.queue;

        if (batch === undefined) {
            if (state.animating) {
                setAnimating(false);
            }

            return;
        }

        if (state.queue.length > MAX_BACKLOG) {
            skipBacklog();

            return;
        }

        playing = true;

        const current = generation;

        setAnimating(true);
        announceMove(describeMoves(batch.events, batch.room));

        void scene.play(batch.events, batch.room).then(() => {
            if (current !== generation) {
                return;
            }

            playing = false;
            completeBatch(batch.id);
            pump();
        });
    };

    const unsubscribe = useSession.subscribe((state, previous) => {
        if (state.snapshotId !== previous.snapshotId) {
            generation += 1;
            playing = false;
            scene.sync(state.displayedRoom);
        } else if (!playing && state.displayedRoom !== previous.displayedRoom) {
            scene.sync(state.displayedRoom);
        }

        if (state.selectedCardId !== previous.selectedCardId) {
            scene.select(state.selectedCardId);
        }

        if (!playing && state.queue !== previous.queue) {
            queueMicrotask(pump);
        }
    });

    const handleVisibilityChange = () => {
        if (document.hidden) {
            scene.finish();
        }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    scene.sync(useSession.getState().displayedRoom);
    pump();

    return () => {
        generation += 1;
        document.removeEventListener(
            "visibilitychange",
            handleVisibilityChange
        );
        unsubscribe();
    };
};

export { connectTableScene };
