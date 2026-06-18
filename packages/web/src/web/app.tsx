import { Route, Switch } from "wouter";
import Index from "./pages/index";
import AdminPage from "./pages/admin";

function App() {
  return (
    <Switch>
      <Route path="/" component={Index} />
      <Route path="/admin" component={AdminPage} />
    </Switch>
  );
}

export default App;
