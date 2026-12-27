import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useToastStore } from '../store/useToastStore.js';

const iconMap = {
  success: { Icon: CheckCircle2, color: 'text-emerald-600', border: 'border-emerald-200' },
  error: { Icon: AlertCircle, color: 'text-rose-600', border: 'border-rose-200' },
  info: { Icon: Info, color: 'text-[#FF6B35]', border: 'border-[#FF6B35]/30' },
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToastStore();

  return (
    <div className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0 pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => {
          const cfg = iconMap[toast.type] || iconMap.info;
          const { Icon } = cfg;
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              className={`pointer-events-auto glass-surface ${cfg.border} flex items-start gap-3 rounded-2xl p-4 shadow-xl`}
            >
              <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${cfg.color}`} />
              <div className="flex-1 min-w-0">
                {toast.title && (
                  <p className="text-sm font-semibold text-[#1C1917]">{toast.title}</p>
                )}
                {toast.message && (
                  <p className="text-xs text-[#57534E] mt-0.5 leading-relaxed">{toast.message}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="text-[#78716C] hover:text-[#1C1917]"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
