import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import BottomNav from "./components/BottomNav";
import Spinner from "./components/Spinner";
import { useMe } from "./lib/queries";
import Account from "./pages/Account";
import Connections from "./pages/Connections";
import Dashboard from "./pages/Dashboard";
import ForgotPassword from "./pages/ForgotPassword";
import Legal from "./pages/Legal";
import ResetPassword from "./pages/ResetPassword";
import Login from "./pages/Login";
import Onboarding from "./pages/Onboarding";
import Preferences from "./pages/Preferences";
import Premium from "./pages/Premium";
import Settings from "./pages/Settings";
import Stats from "./pages/Stats";
import SubscriptionForm from "./pages/SubscriptionForm";
import Subscriptions from "./pages/Subscriptions";
import Welcome from "./pages/Welcome";

/** Requires a session; otherwise sends to the welcome screen. */
function RequireAuth() {
  const { data: user, isLoading } = useMe();
  if (isLoading) return <Spinner full />;
  return user ? <Outlet /> : <Navigate to="/welcome" replace />;
}

/** Main tabs with the bottom navigation bar. */
function TabsLayout() {
  return (
    <div className="mx-auto min-h-screen max-w-lg pb-24">
      <Outlet />
      <BottomNav />
    </div>
  );
}

function PublicOnly() {
  const { data: user, isLoading } = useMe();
  if (isLoading) return <Spinner full />;
  return user ? <Navigate to="/" replace /> : <Outlet />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<PublicOnly />}>
        <Route path="/welcome" element={<Welcome />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>
      {/* Reachable signed in or not */}
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/legal/:page" element={<Legal />} />
      <Route element={<RequireAuth />}>
        <Route element={<TabsLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="subscriptions" element={<Subscriptions />} />
          <Route path="stats" element={<Stats />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="onboarding" element={<Onboarding />} />
        <Route path="subscriptions/new" element={<SubscriptionForm />} />
        <Route path="subscriptions/:id" element={<SubscriptionForm key="edit" />} />
        <Route path="settings/preferences" element={<Preferences />} />
        <Route path="settings/account" element={<Account />} />
        <Route path="settings/connections" element={<Connections />} />
        <Route path="premium" element={<Premium />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
