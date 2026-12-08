import { useTranslation } from "react-i18next";
import { Link, Navigate, useParams } from "react-router-dom";
import PageHeader from "../components/PageHeader";
import { legalDocs } from "../legal/content";

const PAGES = [
  { key: "mentions", label: "Mentions légales" },
  { key: "cgv", label: "CGU / CGV" },
  { key: "confidentialite", label: "Confidentialité" },
] as const;

/** Highlights "[...]" placeholders that still need filling in (see legal/company.ts). */
function Text({ value }: { value: string }) {
  const parts = value.split(/(\[[^\]]+\])/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("[") && p.endsWith("]") ? (
          <mark key={i} className="rounded bg-amber-400/20 px-1 text-amber-200">{p}</mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

export default function Legal() {
  const { page } = useParams();
  const { t, i18n } = useTranslation();
  const doc = page && page in legalDocs ? legalDocs[page as keyof typeof legalDocs] : null;
  if (!doc) return <Navigate to="/legal/mentions" replace />;

  return (
    <div className="mx-auto max-w-2xl pb-12">
      <PageHeader title={t("settings.legal")} />
      <nav className="-mx-0 flex gap-2 overflow-x-auto px-5 pt-4">
        {PAGES.map((p) => (
          <Link key={p.key} to={`/legal/${p.key}`} replace className={`chip ${p.key === page ? "chip-active" : ""}`}>
            {p.label}
          </Link>
        ))}
      </nav>
      {i18n.language === "en" && (
        <p className="mx-5 mt-4 text-xs text-muted">These documents are provided in French, which is the authoritative version.</p>
      )}
      <article className="space-y-6 px-5 pt-6 text-[15px] leading-relaxed text-white/85">
        <h1 className="text-2xl font-bold text-white">{doc.title}</h1>
        {doc.sections.map((s) => (
          <section key={s.title}>
            <h2 className="mb-2 font-semibold text-white">{s.title}</h2>
            {s.paragraphs.map((p, i) => (
              <p key={i} className="mb-2">
                <Text value={p} />
              </p>
            ))}
          </section>
        ))}
      </article>
    </div>
  );
}
