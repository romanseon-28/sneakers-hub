import { Switch, Route, Router } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { Layout } from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import Stock from "@/pages/Stock";
import Sold from "@/pages/Sold";
import AddSneaker from "@/pages/AddSneaker";
import CsvPage from "@/pages/CsvPage";
import Calendar from "@/pages/Calendar";
import Catalogue from "@/pages/Catalogue";
import NotFound from "@/pages/not-found";

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router hook={useHashLocation}>
        <Layout>
          <Switch>
            <Route path="/" component={Dashboard} />
            <Route path="/stock" component={Stock} />
            <Route path="/sold" component={Sold} />
            <Route path="/add" component={AddSneaker} />
            <Route path="/csv" component={CsvPage} />
            <Route path="/calendar" component={Calendar} />
            <Route path="/catalogue" component={Catalogue} />
            <Route component={NotFound} />
          </Switch>
        </Layout>
      </Router>
      <Toaster />
    </QueryClientProvider>
  );
}
