// Pure (no env, no I/O) so it can be used from unit-tested modules.
const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Dark, inline-styled layout shared by every Subly email. */
export function emailLayout(opts: { title: string; body: string; ctaLabel: string; ctaUrl: string; footer: string }) {
  const html = `<!doctype html><html><body style="margin:0;background:#04070f;font-family:Inter,Arial,sans-serif;color:#fff">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table width="100%" style="max-width:480px;background:#0c1220;border:1px solid #1c2740;border-radius:16px" cellpadding="0" cellspacing="0"><tr><td style="padding:28px">
<p style="margin:0 0 20px;font-size:20px;font-weight:700;color:#6ea4ff">Subly</p>
<p style="margin:0 0 8px;font-size:18px;font-weight:600">${escapeHtml(opts.title)}</p>
<p style="margin:0 0 24px;color:#c7d0e3;line-height:1.5">${escapeHtml(opts.body)}</p>
<a href="${opts.ctaUrl}" style="display:inline-block;background:#2f7bff;color:#fff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:600">${escapeHtml(opts.ctaLabel)}</a>
</td></tr></table>
<p style="margin:16px 0 0;font-size:12px;color:#8a97b3">${escapeHtml(opts.footer)}</p>
</td></tr></table></body></html>`;
  const text = `${opts.title}\n\n${opts.body}\n\n${opts.ctaUrl}\n\n${opts.footer}`;
  return { html, text };
}
