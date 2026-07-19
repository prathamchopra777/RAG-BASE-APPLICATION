import { NavLink } from "react-router-dom";
import {
  MessageSquare,
  FileText,
  BarChart3,
  ShieldCheck,
  Moon,
  Sun,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "../lib/utils";

const links = [
  { to: "/chat", label: "Chat", icon: MessageSquare },
  { to: "/documents", label: "Documents", icon: FileText },
  { to: "/evaluation", label: "Evaluation", icon: BarChart3 },
  { to: "/admin", label: "Admin", icon: ShieldCheck },
];

export function Sidebar() {
  const [dark, setDark] = useState<boolean>(
    () => localStorage.getItem("theme") !== "light"
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-black/5 bg-white/60 backdrop-blur-xl dark:border-white/5 dark:bg-black/20">
      <div className="flex items-center gap-2 px-5 py-6">
        <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 shadow-lg shadow-brand-500/30">
          <Sparkles className="size-5 text-white" />
        </div>
        <div>
          <p className="text-sm font-semibold leading-tight text-black/90 dark:text-white">
            ContextFlow AI
          </p>
          <p className="text-[11px] text-black/40 dark:text-white/40">Knowledge Platform</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-gradient-to-r from-brand-500/15 to-accent-500/10 text-brand-600 dark:text-brand-300"
                  : "text-black/55 hover:bg-black/5 dark:text-white/50 dark:hover:bg-white/5"
              )
            }
          >
            <Icon className="size-4" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-black/5 p-3 dark:border-white/5">
        <button
          onClick={() => setDark((d) => !d)}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-black/55 transition-colors hover:bg-black/5 dark:text-white/50 dark:hover:bg-white/5"
        >
          {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          {dark ? "Light mode" : "Dark mode"}
        </button>
      </div>
    </aside>
  );
}
