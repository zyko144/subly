import { useTranslation } from "react-i18next";
import { NavLink } from "react-router-dom";
import Icon from "./Icon";

const items = [
  { to: "/", key: "home", icon: "home" },
  { to: "/subscriptions", key: "subs", icon: "subs" },
  { to: "/stats", key: "stats", icon: "stats" },
  { to: "/settings", key: "settings", icon: "settings" },
] as const;

export default function BottomNav() {
  const { t } = useTranslation();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-ink/85 backdrop-blur-lg">
      <ul className="mx-auto flex max-w-lg justify-around pb-[env(safe-area-inset-bottom)]">
        {items.map((item) => (
          <li key={item.key}>
            <NavLink
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 px-4 pb-2.5 pt-3 text-[11px] transition ${isActive ? "text-accent-soft" : "text-muted"}`
              }
            >
              <Icon name={item.icon} className="h-6 w-6" />
              {t(`nav.${item.key}`)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
