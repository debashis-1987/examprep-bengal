import type { ReactNode } from "react";

// `//host` is protocol-relative, i.e. an off-site link wearing a path's clothes, so a bare "/" is
// only accepted when it is not followed by another slash.
const SAFE_URL = /^(https?:\/\/|\/(?!\/)|#|mailto:)/i;

function isSafeUrl(url: string) {
  return SAFE_URL.test(url.trim());
}

function linkNode(href: string, label: string, key: string | number): ReactNode {
  if (!isSafeUrl(href)) return <span key={key}>{label}</span>;
  const external = /^https?:\/\//i.test(href.trim());
  return (
    <a
      key={key}
      href={href.trim()}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {label}
    </a>
  );
}

function renderInline(text: string): ReactNode[] {
  // Split on images, links, bold and inline code, preserving order.
  const parts = text.split(
    /(!\[[^\]]*\]\([^)]+\)|\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|`[^`]+`)/g
  );
  return parts.map((part, i) => {
    const image = part.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (image) {
      const [, alt, url] = image;
      if (!isSafeUrl(url)) return <span key={i}>{alt}</span>;
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={i} src={url.trim()} alt={alt} className="my-3 max-w-full rounded-xl" />
      );
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) return linkNode(link[2], link[1], i);
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={i}>{part.slice(1, -1)}</code>;
    }
    return <span key={i}>{part}</span>;
  });
}

function splitRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

const isTableDivider = (line: string) => /^\s*\|?[\s:-]+\|[\s:|-]*$/.test(line);

export function Markdown({ content }: { content: string }) {
  const lines = content.split("\n");
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];
  let listType: "ul" | "ol" | null = null;

  const flushList = () => {
    if (listItems.length === 0) return;
    const Tag = listType === "ol" ? "ol" : "ul";
    blocks.push(
      <Tag key={`list-${blocks.length}`}>
        {listItems.map((item, i) => (
          <li key={i}>{renderInline(item)}</li>
        ))}
      </Tag>
    );
    listItems = [];
    listType = null;
  };

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx].trimEnd();
    const trimmed = line.trim();
    if (!trimmed) {
      flushList();
      continue;
    }

    // Headings: ### before ## so the longer marker wins.
    if (trimmed.startsWith("### ")) {
      flushList();
      blocks.push(<h3 key={idx}>{renderInline(trimmed.slice(4))}</h3>);
      continue;
    }
    if (trimmed.startsWith("## ")) {
      flushList();
      blocks.push(<h2 key={idx}>{renderInline(trimmed.slice(3))}</h2>);
      continue;
    }

    // Horizontal rule.
    if (/^(\*{3,}|-{3,}|_{3,})$/.test(trimmed)) {
      flushList();
      blocks.push(<hr key={idx} />);
      continue;
    }

    // Blockquote: gather consecutive "> " lines.
    if (trimmed.startsWith(">")) {
      flushList();
      const quote: string[] = [];
      let j = idx;
      while (j < lines.length && lines[j].trim().startsWith(">")) {
        quote.push(lines[j].trim().replace(/^>\s?/, ""));
        j++;
      }
      blocks.push(
        <blockquote key={idx}>
          {quote.map((q, i) => (
            <p key={i}>{renderInline(q)}</p>
          ))}
        </blockquote>
      );
      idx = j - 1;
      continue;
    }

    // Table: a header row followed by a divider row.
    if (trimmed.includes("|") && idx + 1 < lines.length && isTableDivider(lines[idx + 1])) {
      flushList();
      const header = splitRow(trimmed);
      const rows: string[][] = [];
      let j = idx + 2;
      while (j < lines.length && lines[j].trim().includes("|")) {
        rows.push(splitRow(lines[j]));
        j++;
      }
      blocks.push(
        <div key={idx} className="my-3 overflow-x-auto">
          <table>
            <thead>
              <tr>
                {header.map((cell, i) => (
                  <th key={i}>{renderInline(cell)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, r) => (
                <tr key={r}>
                  {header.map((_, c) => (
                    <td key={c}>{renderInline(row[c] ?? "")}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      idx = j - 1;
      continue;
    }

    const ordered = trimmed.match(/^\d+\.\s+(.*)$/);
    if (ordered) {
      if (listType !== "ol") flushList();
      listType = "ol";
      listItems.push(ordered[1]);
      continue;
    }

    if (trimmed.startsWith("- ")) {
      if (listType !== "ul") flushList();
      listType = "ul";
      listItems.push(trimmed.slice(2));
      continue;
    }

    flushList();
    blocks.push(<p key={idx}>{renderInline(trimmed)}</p>);
  }

  flushList();

  return <div className="prose-note">{blocks}</div>;
}
