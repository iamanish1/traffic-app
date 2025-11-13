import { createBrowserRouter, Navigate } from "react-router-dom";

import { ProtectedRoute } from "./components/routing/ProtectedRoute";
import { AppLayout } from "./layouts/AppLayout";
import { AnalyticsPage } from "./pages/analytics/AnalyticsPage";
import { DashboardPage } from "./pages/dashboard/DashboardPage";
import { LogsPage } from "./pages/logs/LogsPage";
import { LoginPage } from "./pages/auth/LoginPage";
import { SignalManagementPage } from "./pages/signals/SignalManagementPage";
import { NotFoundPage } from "./pages/misc/NotFoundPage";

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <DashboardPage />,
      },
      {
        path: "signals",
        element: (
          <ProtectedRoute allowedRoles={["admin", "operator"]}>
            <SignalManagementPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "analytics",
        element: <AnalyticsPage />,
      },
      {
        path: "logs",
        element: <LogsPage />,
      },
    ],
  },
  {
    path: "*",
    element: <Navigate to="/" replace />,
    errorElement: <NotFoundPage />,
  },
]);


