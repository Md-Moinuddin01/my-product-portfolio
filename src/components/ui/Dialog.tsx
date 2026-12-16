import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Accessible modal using the native HTML <dialog> + showModal() API.
 * Handles top-layer stacking, Esc dismissal, backdrop scroll containment, and focus return automatically.
 */
export function ModalDialog({ open, onClose, title, description, children, className = '' }: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      dlg.showModal();
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    const handleClose = () => {
      dlg.returnValue = '';
      onClose();
    };
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dlg.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dlg.close();
    };
    dlg.addEventListener('close', handleClose);
    dlg.addEventListener('pointerdown', onDown);
    dlg.addEventListener('pointerup', onUp);
    return () => {
      dlg.removeEventListener('close', handleClose);
      dlg.removeEventListener('pointerdown', onDown);
      dlg.removeEventListener('pointerup', onUp);
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      {...({ closedby: 'any' } as Record<string, string>)}
      className={cn('w-full max-w-lg rounded-2xl', className)}
    >
      <div className="surface-3d rounded-2xl border border-[#292929] bg-[#141414] p-6 text-[#F5F5F5] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#292929] pb-4">
          <div>
            <h1 id={titleId} className="text-lg font-semibold text-[#F5F5F5]">
              {title}
            </h1>
            {description && (
              <p id={descId} className="mt-1 text-sm text-[#A1A1AA]">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close dialog"
            className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-lg border border-[#292929] bg-[#1A1A1A] text-[#A1A1AA] hover:border-[#FFD600]/40 hover:text-[#F5F5F5]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </dialog>
  );
}
