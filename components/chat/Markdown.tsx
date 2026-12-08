import { Fragment, type ReactNode } from "react";

/**
 * A deliberately small renderer for the model's text: paragraphs, "- " lists, **bold**, and links
 * to greedyadventures.com only. No raw HTML is ever rendered, and links elsewhere stay plain text.
 */
function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  // **bold**, *italic* or _italic_ (e.g. "*(subject to the operator)*"), greedyadventures.com links.
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\((https:\/\/greedyadventures\.com[^)\s]*)\)|\*([^*\n]+)\*|\b_([^_\n]+)_\b/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(<strong key={`${key}-${i++}`}>{m[1]}</strong>);
    else if (m[4] ?? m[5]) out.push(<em key={`${key}-${i++}`}>{m[4] ?? m[5]}</em>);
    else out.push(
      <a key={`${key}-${i++}`} href={m[3]} target="_blank" rel="noopener noreferrer">
        {m[2]}
      </a>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ text }: { text: string }) {
  // Horizontal rules ("---", "***", "___") are dropped: the chat has its own spacing.
  const blocks = text
    .split("\n")
    .filter((l) => !/^\s*([-*_])(\s*\1){2,}\s*$/.test(l))
    .join("\n")
    .trim()
    .split(/\n{2,}/)
    .filter((b) => b.trim());
  return (
    <div className="gc-text">
      {blocks.map((block, b) => {
        const lines = block.split("\n");
        const isList = lines.every((l) => /^\s*([-*•]|\d+\.)\s+/.test(l));
        if (isList) {
          return (
            <ul key={b}>
              {lines.map((l, i) => (
                <li key={i}>{inline(l.replace(/^\s*([-*•]|\d+\.)\s+/, ""), `${b}-${i}`)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={b}>
            {lines.map((l, i) => (
              <Fragment key={i}>
                {i > 0 && <br />}
                {inline(l.replace(/^#+\s*/, ""), `${b}-${i}`)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
