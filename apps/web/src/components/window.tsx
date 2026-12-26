import type { CSSProperties, ReactNode } from "react";

type WindowProps = {
    active?: boolean;
    children?: ReactNode;
    className?: string;
    // Shown on both sides of the title
    icon?: ReactNode;
    style?: CSSProperties;
    title: string;
};

// A titled window. The active one has stripes in its title bar.
const Window = (props: WindowProps) => {
    const {
        active = false,
        children,
        className = "",
        icon,
        style,
        title,
    } = props;

    return (
        <section
            aria-label={title}
            className={`window ${active ? "active" : ""} ${className}`}
            style={style}>
            <header className="window-bar">
                <h2>
                    {icon}
                    {title}
                    {icon}
                </h2>
            </header>
            <div className="window-body">{children}</div>
        </section>
    );
};

export { Window };
