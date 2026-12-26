import type { RoomSettings } from "@uno/protocol";
import {
    MAX_TARGET_SCORE,
    MIN_TARGET_SCORE,
    TARGET_SCORE_STEP,
} from "@uno/engine";
import { range } from "lodash-es";
import { SettingRow } from "./setting-row";

type SettingsFieldsProps = {
    // Left out for guests, who see the values but can't change them
    onChange?: (settings: RoomSettings) => void;
    settings: RoomSettings;
};

const TARGET_OPTIONS = range(
    MIN_TARGET_SCORE,
    MAX_TARGET_SCORE + 1,
    TARGET_SCORE_STEP
);

const TURN_TIMER_OPTIONS: readonly (null | number)[] = [null, 30, 60, 90, 120];

const SettingsFields = (props: SettingsFieldsProps) => {
    const { onChange, settings } = props;

    const handleTargetChange =
        onChange === undefined
            ? undefined
            : (targetScore: number) => onChange({ ...settings, targetScore });

    const handleTimerChange =
        onChange === undefined
            ? undefined
            : (turnTimerSeconds: null | number) =>
                  onChange({ ...settings, turnTimerSeconds });

    return (
        <div className="settings">
            <SettingRow
                format={String}
                label="Points to win"
                onChange={handleTargetChange}
                options={TARGET_OPTIONS}
                value={settings.targetScore}
            />
            <SettingRow
                format={(seconds) => (seconds === null ? "Off" : `${seconds}s`)}
                label="Turn timer"
                onChange={handleTimerChange}
                options={TURN_TIMER_OPTIONS}
                value={settings.turnTimerSeconds}
            />
        </div>
    );
};

export { SettingsFields };
