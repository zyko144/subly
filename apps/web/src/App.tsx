import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import BottomNav from "./components/BottomNav";
import Spinner from "./components/Spinner";
import { useMe } from "./lib/queries";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Settings from "./pages/Settings";
import SubscriptionForm from "./pages/SubscriptionForm";
import Subscriptions from "./pages/Subscriptions";

function ProtectedLayout() {
  const { data: user, isLoading } = useMe();
  if (isLoading) return <Spinner full />;
  if (!user) return <Navigate to="/login" replace />;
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
  return user ? <Navigate to="/" replace /> : <Login />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<PublicOnly />} />
      <Route element={<ProtectedLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="subscriptions" element={<Subscriptions />} />
        <Route path="subscriptions/new" element={<SubscriptionForm />} />
        <Route path="subscriptions/:id" element={<SubscriptionForm />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
