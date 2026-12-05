import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info } from 'lucide-react';

const ToastCtx = createContext(() => {});
const ICONS = { ok: CheckCircle2, error: AlertTriangle, info: Info };

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const toast = useCallback((msg, type = 'ok') => {
    const id = Math.random().toString(36).slice(2);
    setItems((l) => [...l.slice(-3), { id, msg, type }]);
    setTimeout(() => setItems((l) => l.map((t) => (t.id === id ? { ...t, leaving: true } : t))), 3200);
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), 3700);
  }, []);
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map(({ id, msg, type, leaving }) => {
          const I = ICONS[type];
          return <div key={id} className={`toast ${type}` + (leaving ? ' leaving' : '')}><I size={17} /> {msg}</div>;
        })}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
