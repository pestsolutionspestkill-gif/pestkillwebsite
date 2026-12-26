// Safe renderer for blog library articles (Markdown subset). Builds React elements only, so any
// HTML in an article is shown as text and can never run. Supported: ## and ### headings, "- " and
// "1. " lists, "> " tips, | a | b | tables, **bold**, *italic* and [text](/internal-path) links (site paths only).
import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Lightbulb } from 'lucide-react';

export const headingId = (text) => String(text).toLowerCase().replace(/\*\*/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'section';

const SAFE_PATH = /^\/(?!\/)[A-Za-z0-9\-._~/?#=&%]*$/;

/** Inline Markdown: **bold**, *italic*, [text](/path). Everything else is plain text. */
export const inline = (text, keyBase = 'i') => {
  const out = [];
  const re = /\*\*([^*]+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|\*([^*\s][^*]*?)\*/g;
  let last = 0;
  let m;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = `${keyBase}-${k += 1}`;
    if (m[1] !== undefined) out.push(<strong key={key}>{inline(m[1], key)}</strong>);
    else if (m[2] !== undefined) {
      out.push(SAFE_PATH.test(m[3]) ? <Link key={key} to={m[3]}>{m[2]}</Link> : <Fragment key={key}>{m[2]}</Fragment>);
    } else out.push(<em key={key}>{inline(m[4], key)}</em>);
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
};

const cells = (line) => line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

/** Splits the body into blocks: { type: h2|h3|p|ul|ol|tip|table, text|items|rows }. */
export const parseBlocks = (body) => {
  const blocks = [];
  let para = [];
  let list = null;
  let gap = true;
  const flushPara = () => { if (para.length) { blocks.push({ type: 'p', text: para.join(' ') }); para = []; } };
  const flushList = () => { if (list) { blocks.push(list); list = null; } };
  for (const raw of String(body || '').replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim();
    let m;
    if (!line) { flushPara(); flushList(); gap = true; continue; }
    const afterGap = gap;
    gap = false;
    if ((m = /^(#{2,4})\s+(.+)$/.exec(line))) {
      flushPara(); flushList();
      blocks.push({ type: m[1].length === 2 ? 'h2' : 'h3', text: m[2].replace(/\*\*/g, '').trim() });
    } else if ((m = /^[-*•]\s+(.+)$/.exec(line))) {
      flushPara();
      if (list?.type !== 'ul') { flushList(); list = { type: 'ul', items: [] }; }
      list.items.push(m[1]);
    } else if ((m = /^\d+[.)]\s+(.+)$/.exec(line))) {
      flushPara();
      if (list?.type !== 'ol') { flushList(); list = { type: 'ol', items: [] }; }
      list.items.push(m[1]);
    } else if ((m = /^>\s?(.*)$/.exec(line))) {
      flushPara(); flushList();
      const prev = blocks[blocks.length - 1];
      if (prev?.type === 'tip' && !afterGap) prev.text += ` ${m[1]}`; else blocks.push({ type: 'tip', text: m[1] });
    } else if (/^\|.*\|$/.test(line)) {
      flushPara(); flushList();
      if (/^\|[\s|:-]+\|$/.test(line)) continue;
      const prev = blocks[blocks.length - 1];
      if (prev?.type === 'table' && !afterGap) prev.rows.push(cells(line)); else blocks.push({ type: 'table', rows: [cells(line)] });
    } else if (/^#\s/.test(line)) {
      flushPara(); flushList();
      blocks.push({ type: 'h2', text: line.replace(/^#\s+/, '') });
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara(); flushList();
  return blocks;
};

const isFaqHeading = (b) => b.type === 'h2' && /^faqs?\b|frequently asked/i.test(b.text);

const Block = ({ b, i }) => {
  const key = `b${i}`;
  switch (b.type) {
    case 'h2': return <h2 id={headingId(b.text)}>{b.text}</h2>;
    case 'h3': return <h3>{b.text}</h3>;
    case 'ul': return <ul>{b.items.map((it, j) => <li key={j}>{inline(it, `${key}-${j}`)}</li>)}</ul>;
    case 'ol': return <ol>{b.items.map((it, j) => <li key={j}>{inline(it, `${key}-${j}`)}</li>)}</ol>;
    case 'tip': return <aside className="ab-tip"><Lightbulb size={18} aria-hidden="true" /><p>{inline(b.text, key)}</p></aside>;
    case 'table': return (
      <div className="post-table" tabIndex={0} role="region" aria-label={b.rows[0].join(', ') || 'Table'}>
        <table>
          <thead><tr>{b.rows[0].map((c, j) => <th key={j} scope="col">{inline(c, `${key}-h${j}`)}</th>)}</tr></thead>
          <tbody>{b.rows.slice(1).map((r, k) => <tr key={k}>{r.map((c, j) => <td key={j}>{inline(c, `${key}-${k}-${j}`)}</td>)}</tr>)}</tbody>
        </table>
      </div>
    );
    default: return <p>{inline(b.text, key)}</p>;
  }
};

/** FAQ accordion. */
export const FaqList = ({ faqs }) => (
  <div className="ab-faqs">
    {faqs.map((f, i) => (
      <details key={i} open={i === 0}>
        <summary>{f.q}<ChevronDown size={18} aria-hidden="true" /></summary>
        <p>{inline(f.a, `faq${i}`)}</p>
      </details>
    ))}
  </div>
);

/**
 * The article body. The "## FAQs" section is shown as an accordion (from `faqs`, parsed by the
 * server); `insertAfter` (e.g. a call-to-action box) is placed after the given number of ## sections.
 */
const ArticleBody = ({ body, faqs = [], insert = null, insertAfterSection = 2 }) => {
  const blocks = parseBlocks(body);
  const out = [];
  let h2s = 0;
  blocks.forEach((b, i) => {
    if (b.type === 'h2') {
      h2s += 1;
      if (insert && h2s === insertAfterSection + 1) out.push(<Fragment key="insert">{insert}</Fragment>);
      if (isFaqHeading(b)) {
        out.push(<h2 key={`b${i}`} id="faqs">Frequently asked questions</h2>);
        if (faqs.length) out.push(<FaqList key="faqs" faqs={faqs} />);
        return;
      }
    }
    out.push(<Block key={`b${i}`} b={b} i={i} />);
  });
  return <div className="ab-body">{out}</div>;
};

export default ArticleBody;
