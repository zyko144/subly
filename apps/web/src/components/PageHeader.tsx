import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "./Icon";

/** Top bar with a back arrow, a centred title and an optional right-side action. */
export default function PageHeader({ title, right }: { title?: string; right?: ReactNode }) {
  const navigate = useNavigate();
  return (
    <header className="grid grid-cols-[40px_1fr_auto] items-center px-4 pt-5">
      <button onClick={() => navigate(-1)} className="flex h-10 w-10 items-center justify-center rounded-full text-white/80 hover:bg-raised" aria-label="Back">
        <Icon name="back" className="h-6 w-6" />
      </button>
      <h1 className="text-center text-base font-semibold">{title}</h1>
      <div className="flex min-w-10 justify-end">{right}</div>
    </header>
  );
}
