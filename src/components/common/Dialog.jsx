import { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';

let openCount = 0;

export default function Dialog({ open, onClose, title, children, footer }) {
  useEffect(() => {
    if (!open) return;

    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }

    document.addEventListener('keydown', onKey);

    // Ref-counted scroll lock so multiple overlapping dialogs don't
    // leave overflow:hidden stuck after the last one closes.
    openCount += 1;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKey);
      openCount = Math.max(0, openCount - 1);
      if (openCount === 0) {
        document.body.style.overflow = '';
      }
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="dialog-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={onClose}
          role="presentation"
        >
          <motion.div
            className="dialog"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="dialog-header">
              <h2>{title}</h2>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={onClose}
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>
            <div className="dialog-body">{children}</div>
            {footer ? <div className="dialog-footer">{footer}</div> : null}
          </motion.div>
        </motion.div>
      )}

      <style>{`
        .dialog-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(18, 18, 18, 0.45);
          display: grid;
          place-items: center;
          padding: var(--s-4);
          z-index: 50;
        }
        .dialog {
          background: var(--surface);
          border-radius: var(--r-md);
          box-shadow: var(--shadow-dialog);
          width: 100%;
          max-width: 560px;
          max-height: 88vh;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .dialog-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: var(--s-3);
          padding: var(--s-4) var(--s-5);
          border-bottom: 1px solid var(--border);
        }
        .dialog-header h2 {
          font-family: var(--font-serif);
          font-size: var(--fs-lg);
          line-height: 1.3;
        }
        .dialog-body {
          padding: var(--s-5);
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: var(--s-4);
        }
        .dialog-footer {
          padding: var(--s-4) var(--s-5);
          border-top: 1px solid var(--border);
          display: flex;
          justify-content: flex-end;
          gap: var(--s-3);
          background: var(--surface-2);
        }
        @media (max-width: 640px) {
          .dialog { max-height: 92vh; }
          .dialog-body { padding: var(--s-4); }
          .dialog-header, .dialog-footer { padding: var(--s-3) var(--s-4); }
        }
      `}</style>
    </AnimatePresence>
  );
}