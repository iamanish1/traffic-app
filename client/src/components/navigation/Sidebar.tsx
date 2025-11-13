import { NavLink } from "react-router-dom";

import { useAuthStore } from "../../store/authStore";

const navigation = [
  { to: "/", label: "Dashboard", icon: "[DB]" },
  { to: "/signals", label: "Signal Control", icon: "[SG]" },
  { to: "/analytics", label: "Analytics", icon: "[AN]" },
  { to: "/logs", label: "Logs & Events", icon: "[LG]" },
] as const;

export const Sidebar = () => {
  const { user } = useAuthStore();

  return (
    <aside className="flex h-full w-64 flex-col bg-slate-950 text-slate-100">
      <div className="px-6 py-5">
        <div className="text-lg font-semibold">IntelliFlow AI</div>
        <p className="mt-1 text-sm text-slate-400">Smart Traffic Operations Center</p>
      </div>
      <div className="px-6 pb-4">
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
          <p className="text-sm font-medium text-slate-200">{user?.name}</p>
          <p className="text-xs text-slate-400">{user?.role === "admin" ? "Administrator" : "Operator"}</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1 px-4">
        {navigation.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              [
                "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-slate-800 text-white"
                  : "text-slate-400 hover:bg-slate-800/60 hover:text-white",
              ].join(" ")
            }
          >
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="px-6 py-4 text-xs text-slate-500">
        <p>© {new Date().getFullYear()} IntelliFlow AI</p>
        <p>Driving smarter cities.</p>
      </div>
    </aside>
  );
};


