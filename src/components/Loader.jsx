export default function Loader({ label = 'Assembling suit' }) {
  return (
    <div className="loader">
      <div className="nano-blob" aria-hidden="true"><span /><span /><span /></div>
      <p className="mono">{label}…</p>
    </div>
  );
}
