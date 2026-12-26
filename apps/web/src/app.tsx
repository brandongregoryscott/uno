import { Route, Switch } from "wouter";
import { Toast } from "./components/toast";
import { GamePage } from "./pages/game-page";
import { HomePage } from "./pages/home-page";

const App = () => (
    <>
        <Switch>
            <Route component={HomePage} path="/" />
            <Route component={GamePage} path="/g/:code" />
            <Route component={HomePage} />
        </Switch>
        <Toast />
    </>
);

export { App };
