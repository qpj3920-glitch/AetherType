import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Icon } from './Icon';

type ToastTone = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  tone: ToastTone;
  title: string;
  description?: string;
}

interface ToastApi {
  push: (toast: { tone?: ToastTone; title: string; description?: string }) => void;
}

const ToastContext = createContext<ToastApi | null>(null);
let toastCounter = 0;

const TONE_STYLES: Record<ToastTone, { icon: 'check' | 'alert' | 'info'; color: string }> = {
  success: { icon: 'check', color: 'text-jade' },
  error: { icon: 'alert', color: 'text-coral' },
  info: { icon: 'info', color: 'text-gold' },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timers = useRef<number[]>([]);

  const dismiss = useCallback((id: number) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const push = useCallback<ToastApi['push']>(
    ({ tone = 'success', title, description }) => {
      toastCounter += 1;
      const id = toastCounter;
      setItems((prev) => [...prev.slice(-2), { id, tone, title, description }]);
      const timer = window.setTimeout(() => dismiss(id), 4600);
      timers.current.push(timer);
    },
    [dismiss],
  );

  useEffect(() => {
    const tracked = timers.current;
    return () => {
      tracked.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-4 bottom-20 z-[70] flex flex-col items-center gap-2 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:items-end"
        aria-live="polite"
        aria-atomic="false"
      >
        {items.map((item) => {
          const tone = TONE_STYLES[item.tone];
          return (
            <div key={item.id} className="toast" data-tone={item.tone} role="status">
              <span className={`mt-0.5 shrink-0 ${tone.color}`}>
                <Icon name={tone.icon} size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium leading-snug text-text">{item.title}</p>
                {item.description ? (
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">{item.description}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-faint transition hover:bg-white/5 hover:text-text"
                aria-label="ปิดการแจ้งเตือน"
              >
                <Icon name="close" size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
}
