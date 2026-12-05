// Small, safe renderer for the light markdown the AI returns (no raw HTML).
const inline = (s) => s.split(/(\*\*[^*]+\*\*|`[^`]+`|\[unclear\])/g).map((p, i) => {
  if (p.startsWith('**') && p.endsWith('**') && p.length > 4) return <strong key={i}>{p.slice(2, -2)}</strong>;
  if (p.startsWith('`') && p.endsWith('`') && p.length > 2) return <code key={i}>{p.slice(1, -1)}</code>;
  if (p === '[unclear]') return <mark key={i}>unclear</mark>;
  return p;
});

export default function Markdown({ text }) {
  const blocks = [];
  let list = null, code = null;
  for (const line of String(text || '').split('\n')) {
    if (line.trim().startsWith('```')) { if (code) { blocks.push({ t: 'pre', v: code.join('\n') }); code = null; } else { code = []; list = null; } continue; }
    if (code) { code.push(line); continue; }
    const li = line.match(/^\s*([-*•]|\d+[.)])\s+(.*)/);
    if (li) {
      const ordered = /\d/.test(li[1]);
      if (!list || list.ordered !== ordered) { list = { t: 'list', ordered, start: ordered ? parseInt(li[1], 10) : 1, items: [] }; blocks.push(list); }
      list.items.push(li[2]); continue;
    }
    list = null;
    const h = line.match(/^#{1,6}\s+(.*)/);
    if (h) blocks.push({ t: 'h', v: h[1] });
    else if (line.trim()) blocks.push({ t: 'p', v: line });
  }
  if (code) blocks.push({ t: 'pre', v: code.join('\n') });
  return (
    <div className="md">
      {blocks.map((b, i) => {
        if (b.t === 'h') return <h4 key={i}>{inline(b.v)}</h4>;
        if (b.t === 'pre') return <pre key={i}>{b.v}</pre>;
        if (b.t === 'list') { const L = b.ordered ? 'ol' : 'ul'; return <L key={i} start={b.ordered ? b.start : undefined}>{b.items.map((x, j) => <li key={j}>{inline(x)}</li>)}</L>; }
        return <p key={i}>{inline(b.v)}</p>;
      })}
    </div>
  );
}
