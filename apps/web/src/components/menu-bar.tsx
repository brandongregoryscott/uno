import type { ReactNode } from "react";
import { Logo } from "./logo";
import { RulesButton } from "./rules-button";

type MenuBarProps = {
    children?: ReactNode;
    status?: ReactNode;
};

const MenuBar = (props: MenuBarProps) => {
    const { children, status } = props;

    return (
        <nav className="menu-bar">
            <Logo />
            {children}
            <RulesButton />
            <div className="menu-status">{status}</div>
        </nav>
    );
};

export { MenuBar };
