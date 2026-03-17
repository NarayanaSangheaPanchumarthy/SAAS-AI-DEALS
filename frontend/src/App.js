import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { Toaster } from "./components/ui/sonner";

// Pages
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import DealDetail from "./pages/DealDetail";
import Watchlist from "./pages/Watchlist";
import Categories from "./pages/Categories";
import Compare from "./pages/Compare";
import Insights from "./pages/Insights";
import Pricing from "./pages/Pricing";
import Settings from "./pages/Settings";
import PaymentSuccess from "./pages/PaymentSuccess";

// Layout
import DashboardLayout from "./components/layout/DashboardLayout";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/register" element={<Auth mode="register" />} />
          <Route path="/payment-success" element={<PaymentSuccess />} />

          {/* Dashboard Routes (Protected) */}
          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="deals/:dealId" element={<DealDetail />} />
            <Route path="watchlist" element={<Watchlist />} />
            <Route path="categories" element={<Categories />} />
            <Route path="compare" element={<Compare />} />
            <Route path="insights" element={<Insights />} />
            <Route path="pricing" element={<Pricing />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster position="bottom-right" richColors />
    </AuthProvider>
  );
}

export default App;
