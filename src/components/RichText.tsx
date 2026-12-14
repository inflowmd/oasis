import Link from "next/link";
import type { ReactNode } from "react";

// Renders **bold** and [text](href) inside blog copy. Everything else stays plain text.
export default function RichText({ text }: { text: string }) {
  const out: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) {
      out.push(<strong key={k++} style={{ color: "var(--td)" }}>{m[1]}</strong>);
    } else {
      const href = m[3];
      const style = { color: "var(--gd)", textDecoration: "underline", textUnderlineOffset: "0.15em" } as const;
      out.push(
        href.startsWith("/") ? (
          <Link key={k++} href={href} style={style}>
            {m[2]}
          </Link>
        ) : (
          <a key={k++} href={href} target="_blank" rel="noopener noreferrer" style={style}>
            {m[2]}
          </a>
        ),
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}
