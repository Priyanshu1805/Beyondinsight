import React, { useState, useEffect, useCallback } from 'react';
import { CheckCircle2, XCircle, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export function useToast() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, message }]);
  }, []);

  return { toasts, dismiss, showToast };
}

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function Toast({ toasts, onDismiss }: ToastProps) {
  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-3 pointer-events-none w-full max-w-[340px] px-4 sm:px-0">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

interface ToastItemProps {
  key?: string;
  toast: ToastMessage;
  onDismiss: (id: string) => void;
}

function ToastItem({ toast, onDismiss }: ToastItemProps) {
  const [isEntering, setIsEntering] = useState(true);

  useEffect(() => {
    const enterTimeout = setTimeout(() => {
      setIsEntering(false);
    }, 10);

    const autoDismissTimeout = setTimeout(() => {
      onDismiss(toast.id);
    }, 3000);

    return () => {
      clearTimeout(enterTimeout);
      clearTimeout(autoDismissTimeout);
    };
  }, [toast.id, onDismiss]);

  const getIcon = () => {
    switch (toast.type) {
      case 'success':
        return <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />;
      case 'error':
        return <XCircle className="h-5 w-5 text-red-400 shrink-0" />;
      case 'info':
        return <Info className="h-5 w-5 text-blue-400 shrink-0" />;
    }
  };

  const getStyles = () => {
    switch (toast.type) {
      case 'success':
        return 'border-emerald-500/20 bg-slate-900 text-emerald-50';
      case 'error':
        return 'border-red-500/20 bg-slate-900 text-red-50';
      case 'info':
        return 'border-blue-500/20 bg-slate-900 text-blue-50';
    }
  };

  return (
    <div
      className={`pointer-events-auto min-w-[220px] max-w-[340px] flex items-start gap-3 p-4 rounded-xl border shadow-2xl transition-all duration-300 ${getStyles()} ${
        isEntering ? 'opacity-0 translate-y-2' : 'opacity-100 translate-y-0'
      }`}
    >
      {getIcon()}
      <p className="flex-1 text-xs font-sans font-medium leading-relaxed">
        {toast.message}
      </p>
      <button
        onClick={() => onDismiss(toast.id)}
        className="text-slate-400 hover:text-slate-200 p-0.5 rounded transition-colors focus:outline-none"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
