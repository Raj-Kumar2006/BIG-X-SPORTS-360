import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { cn } from '../lib/utils';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

interface ToastContextType {
  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, 'id'>) => void;
  removeToast: (id: string) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

// Standalone toast helper that can be called from outside React components
type ToastHandler = {
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
};

export const toast: ToastHandler = {
  success: () => {},
  error: () => {},
  info: () => {},
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    ({ type, title, message, duration = 3500 }: Omit<ToastItem, 'id'>) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      const newToast: ToastItem = { id, type, title, message, duration };

      setToasts((prev) => [...prev, newToast]);

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  const success = useCallback(
    (title: string, message?: string) => {
      addToast({ type: 'success', title, message });
    },
    [addToast]
  );

  const error = useCallback(
    (title: string, message?: string) => {
      addToast({ type: 'error', title, message, duration: 4500 });
    },
    [addToast]
  );

  const info = useCallback(
    (title: string, message?: string) => {
      addToast({ type: 'info', title, message });
    },
    [addToast]
  );

  // Link standalone toast object to this provider
  useEffect(() => {
    toast.success = success;
    toast.error = error;
    toast.info = info;
  }, [success, error, info]);

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast, success, error, info }}>
      {children}

      {/* Floating Toast Container (Top-Right) */}
      <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 max-w-[360px] w-full pointer-events-none px-3 sm:px-0">
        {toasts.map((t) => {
          const isSuccess = t.type === 'success';
          const isError = t.type === 'error';

          return (
            <div
              key={t.id}
              role="status"
              className={cn(
                'pointer-events-auto flex items-start gap-3 p-3.5 rounded-lg bg-[#0b1120] border border-[#1e293b] border-l-[3px] shadow-[0_14px_34px_-10px_rgba(0,0,0,0.9)] transition-all duration-200 animate-toast text-white',
                isSuccess && 'border-l-emerald-500',
                isError && 'border-l-[#dc2626]',
                !isSuccess && !isError && 'border-l-slate-400'
              )}
            >
              {/* Type Icon */}
              <div
                className={cn(
                  'w-8 h-8 rounded-md flex items-center justify-center shrink-0 border',
                  isSuccess && 'bg-[#0a221d] border-[#134e3f] text-emerald-400',
                  isError && 'bg-[#181220] border-[#3a1a24] text-[#f87171]',
                  !isSuccess && !isError && 'bg-[#131d31] border-[#23304a] text-slate-300'
                )}
              >
                {isSuccess && <CheckCircle2 className="w-4 h-4" />}
                {isError && <AlertCircle className="w-4 h-4" />}
                {!isSuccess && !isError && <Info className="w-4 h-4" />}
              </div>

              {/* Text content */}
              <div className="flex-1 min-w-0 pt-0.5">
                <p className="text-[13px] font-bold text-white leading-tight tracking-tight">
                  {t.title}
                </p>
                {t.message && (
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed break-words">
                    {t.message}
                  </p>
                )}
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                aria-label="Dismiss notification"
                className="text-slate-500 hover:text-white hover:bg-[#131d31] p-1 rounded transition-colors cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
