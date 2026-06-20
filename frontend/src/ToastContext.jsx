import { createContext, useContext, useState, useRef, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

// A tiny global "undo toast" system. The pattern (used for deleting beds and
// gardens): the caller removes the item from the UI immediately, then calls
// undoToast(message, { onUndo, onCommit }). The real, destructive API delete
// lives in onCommit and only fires when the toast times out. Clicking Undo
// cancels the commit and runs onUndo (which restores the UI). This means a
// delete is never lost AND never irreversible within the window — no backend
// changes needed.

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null); // { id, message }
  const timer = useRef(null);
  const commitRef = useRef(null);
  const undoRef = useRef(null);
  const idRef = useRef(0);

  const clearTimer = () => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
  };

  // Run any pending commit immediately (used when a new toast replaces an old
  // one, so the previous delete isn't silently dropped).
  const flush = useCallback(() => {
    if (commitRef.current) { const fn = commitRef.current; commitRef.current = null; fn(); }
  }, []);

  const undoToast = useCallback((message, { onUndo, onCommit, duration = 6000 }) => {
    flush();
    clearTimer();
    commitRef.current = onCommit || null;
    undoRef.current = onUndo || null;
    const id = ++idRef.current;
    setToast({ id, message });
    timer.current = setTimeout(() => {
      flush();
      clearTimer();
      setToast((t) => (t && t.id === id ? null : t));
    }, duration);
  }, [flush]);

  const handleUndo = () => {
    clearTimer();
    commitRef.current = null;            // cancel the pending delete
    const fn = undoRef.current;
    undoRef.current = null;
    setToast(null);
    if (fn) fn();                        // restore the UI
  };

  return (
    <ToastContext.Provider value={{ undoToast }}>
      {children}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            className="toast glass"
            role="status"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="toast-msg">{toast.message}</span>
            <button className="toast-undo" onClick={handleUndo}>↩ Undo</button>
          </motion.div>
        )}
      </AnimatePresence>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
}
