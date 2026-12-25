// Renders article text: "## " or a line in **bold** = heading, "- " list, "1. " steps,
// "| a | b |" table (first row is the head), **bold**, *italic*, [text](/link).
import { Fragment } from 'react';
import { Link } from 'react-router-dom';

const INLINE = /(\*\*.+?\*\*|\*[^*\s][^*]*\*|\[[^\]]+\]\([^)\s]+\))/g;
const inline = (text) => text.split(INLINE).map((part, i) => {
  if (/^\*\*.+\*\*$/.test(part)) return <strong key={i}>{part.slice(2, -2)}</strong>;
  if (/^\*[^*]+\*$/.test(part)) return <em key={i}>{part.slice(1, -1)}</em>;
  const m = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
  if (m) return m[2].startsWith('/') ? <Link key={i} to={m[2]}>{m[1]}</Link> : <a key={i} href={m[2]} target="_blank" rel="noopener noreferrer">{m[1]}</a>;
  return <Fragment key={i}>{part}</Fragment>;
});

const kind = (line) => {
  if (/^#{2,3} /.test(line) || /^\*\*[^*]+\*\*:?$/.test(line)) return 'h';
  if (/^[-•] /.test(line)) return 'ul';
  if (/^\d+\. /.test(line)) return 'ol';
  if (/^\|.*\|$/.test(line)) return 'table';
  return 'p';
};

export const parsePost = (text) => {
  const blocks = [];
  let gap = true;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) { gap = true; continue; }
    const type = kind(line);
    const last = blocks[blocks.length - 1];
    if (last && last.type === type && type !== 'h' && (!gap || type !== 'p')) last.lines.push(line);
    else blocks.push({ type, lines: [line] });
    gap = false;
  }
  return blocks;
};

const cells = (line) => line.slice(1, -1).split('|').map((c) => c.trim());

const PostBody = ({ text }) => parsePost(text).map(({ type, lines }, i) => {
  if (type === 'h') return <h2 key={i}>{lines[0].replace(/^#+ |^\*\*|\*\*:?$/g, '').replace(/:$/, '')}</h2>;
  if (type === 'ul') return <ul key={i}>{lines.map((l, k) => <li key={k}>{inline(l.slice(2))}</li>)}</ul>;
  if (type === 'ol') return <ol key={i}>{lines.map((l, k) => <li key={k}>{inline(l.replace(/^\d+\. /, ''))}</li>)}</ol>;
  if (type === 'table') {
    const rows = lines.filter((l) => !/^\|[\s|:-]+\|$/.test(l)).map(cells);
    return (
      <div key={i} className="post-table" tabIndex={0} role="region" aria-label="Table">
        <table>
          <thead><tr>{rows[0].map((c, k) => <th key={k} scope="col">{inline(c)}</th>)}</tr></thead>
          <tbody>{rows.slice(1).map((r, k) => <tr key={k}>{r.map((c, j) => <td key={j}>{inline(c)}</td>)}</tr>)}</tbody>
        </table>
      </div>
    );
  }
  return <p key={i}>{lines.map((l, k) => <Fragment key={k}>{k > 0 && <br />}{inline(l)}</Fragment>)}</p>;
});

export default PostBody;
