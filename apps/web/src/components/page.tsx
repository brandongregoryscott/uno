import type { ReactNode } from "react";
import { MenuBar } from "./menu-bar";

type PageProps = {
    children: ReactNode;
    menu?: ReactNode;
};

const Page = (props: PageProps) => {
    const { children, menu } = props;

    return (
        <div className="page">
            <MenuBar>{menu}</MenuBar>
            <main className="page-content">{children}</main>
        </div>
    );
};

export { Page };
