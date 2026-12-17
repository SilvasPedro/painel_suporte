import React, { useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { isBackdropClick } from '../../utils/modalA11y';
import { useDialogBehavior } from '../../hooks/useDialogBehavior';

const modalSizes = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  full: 'max-w-[95vw]',
};

/**
 * Moldura de diálogo para modais com visual próprio. Troque o <div fixed inset-0> do modal por ela:
 * o visual (classes do fundo e do painel) continua o mesmo e ganha ESC, foco preso/restaurado,
 * role="dialog", aria-modal e fechar ao clicar no fundo.
 *
 * - `className`: classes do fundo (o antigo <div fixed inset-0 ...>).
 * - `onClose`: o mesmo que o botão X usa (se há aviso de rascunho, passe o guardClose).
 * - `labelledBy`: id do título (ou use `label` para um nome direto). `role="alertdialog"` para confirmações.
 */
export const ModalFrame = ({
    onClose,
    className,
    children,
    labelledBy,
    describedBy,
    label,
    role = 'dialog',
    closeOnEsc = true,
    closeOnOverlay = true,
    lockScroll = true,
    ...rest
}) => {
    const ref = useRef(null);
    const down = useRef(null);
    useDialogBehavior(ref, { onClose, closeOnEsc, lockScroll });

    const node = (
        <div
            {...rest}
            ref={ref}
            role={role}
            aria-modal="true"
            aria-labelledby={labelledBy}
            aria-describedby={describedBy}
            aria-label={labelledBy ? undefined : label}
            tabIndex={-1}
            className={cn(className, 'outline-none')}
            onMouseDown={(e) => { down.current = e.target; rest.onMouseDown?.(e); }}
            onClick={(e) => {
                if (closeOnOverlay && isBackdropClick(down.current, e.target, e.currentTarget)) onClose?.();
                down.current = null;
                rest.onClick?.(e);
            }}
        >
            {children}
        </div>
    );
    // Portal no body: sem isso, um ancestral com transform/overflow prende o 'fixed' e o modal fica sob a barra do topo, sem o desfoque cobrindo a tela.
    return typeof document === 'undefined' ? node : createPortal(node, document.body);
};

const ModalLayer = ({ onClose, title, description, children, footer, size, className, showCloseButton, closeOnEsc, closeOnOverlay }) => {
    const ref = useRef(null);
    const titleId = useId();
    const descId = useId();
    useDialogBehavior(ref, { onClose, closeOnEsc });

    return (
        <div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            aria-label={title ? undefined : 'Janela'}
            aria-describedby={description ? descId : undefined}
            tabIndex={-1}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 overflow-y-auto outline-none"
        >
          {/* Backdrop Fosco com Blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.32, 0.72, 0, 1] }}
            onClick={closeOnOverlay ? onClose : undefined}
            aria-hidden="true"
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 4, transition: { duration: 0.14, ease: 'easeIn' } }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'relative w-full z-10 bg-surface border border-subtle rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]',
              modalSizes[size] || modalSizes.md,
              className
            )}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            {(title || showCloseButton) && (
              <div className="p-5 pb-3 border-b border-subtle flex items-start justify-between gap-4">
                <div>
                  {title && (
                    <h2 id={titleId} className="font-brand text-lg font-bold text-primary-hub tracking-tight">
                      {title}
                    </h2>
                  )}
                  {description && (
                    <p id={descId} className="text-xs text-secondary-hub mt-0.5 leading-relaxed">
                      {description}
                    </p>
                  )}
                </div>

                {showCloseButton && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="p-1.5 rounded-lg text-secondary-hub hover:text-primary-hub hover:bg-subtle transition-colors cursor-pointer"
                    aria-label="Fechar modal"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            {/* Conteúdo com Scroll Suave */}
            <div className="p-5 overflow-y-auto flex-1">
              {children}
            </div>

            {/* Footer */}
            {footer && (
              <div className="p-4 px-5 border-t border-subtle bg-subtle/40 flex items-center justify-end gap-2.5">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
    );
};

export const Modal = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  className,
  showCloseButton = true,
  closeOnEsc = true,
  closeOnOverlay = true,
}) => {
    const tree = (
    <AnimatePresence>
      {isOpen && (
        <ModalLayer
          onClose={onClose}
          title={title}
          description={description}
          footer={footer}
          size={size}
          className={className}
          showCloseButton={showCloseButton}
          closeOnEsc={closeOnEsc}
          closeOnOverlay={closeOnOverlay}
        >
          {children}
        </ModalLayer>
      )}
    </AnimatePresence>
    );
    return typeof document === 'undefined' ? tree : createPortal(tree, document.body);
};

export default Modal;
