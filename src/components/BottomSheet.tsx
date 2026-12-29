import React, { useEffect } from 'react'
import { AnimatePresence, motion, useDragControls } from 'framer-motion'
import { X } from 'lucide-react'

interface BottomSheetProps {
  open: boolean
  onClose: () => void
  title?: string
  subtitle?: string
  headerRight?: React.ReactNode
  children: React.ReactNode
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  headerRight,
  children,
}) => {
  const dragControls = useDragControls()

  useEffect(() => {
    if (!open) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center"
          role="dialog"
          aria-modal="true"
        >
          {/* Dimmed Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/45 backdrop-blur-[3px]"
          />

          {/* Springy Bottom Sheet Container (Amie 2494043873 pattern) */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 34, mass: 0.9 }}
            drag="y"
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.45 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 100 || info.velocity.y > 500) {
                onClose()
              }
            }}
            className="relative z-10 w-full max-w-[448px] max-h-[88dvh] flex flex-col rounded-t-[28px] overflow-hidden"
            style={{
              background: 'var(--bg-surface)',
              boxShadow: 'var(--shadow-sheet)',
              borderTop: '1px solid var(--border-strong)',
            }}
          >
            {/* Drag Handle (only this triggers sheet drag, so body scrolls natively!) */}
            <div
              onPointerDown={(e) => dragControls.start(e)}
              className="flex justify-center pt-3 pb-1.5 cursor-grab active:cursor-grabbing shrink-0 touch-none"
            >
              <div
                className="w-10 h-1.5 rounded-full"
                style={{ background: 'var(--border-strong)' }}
              />
            </div>

            {/* Header */}
            {(title || headerRight) && (
              <div className="flex items-start justify-between gap-3 px-5 pt-1 pb-3 shrink-0">
                <div className="min-w-0">
                  {title && (
                    <h2
                      className="text-lg font-bold tracking-tight"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {title}
                    </h2>
                  )}
                  {subtitle && (
                    <p
                      className="text-xs mt-0.5 leading-snug"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {subtitle}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {headerRight}
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="ปิด"
                    className="w-8 h-8 rounded-full flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
                    style={{
                      background: 'var(--bg-surface-soft)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Body */}
            <div className="overflow-y-auto overscroll-contain px-5 pb-[max(24px,env(safe-area-inset-bottom))] flex-1">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
