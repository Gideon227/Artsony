'use client'

import type { ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { cn } from '@/utils'

interface UploadDialogProps {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  showClose?: boolean
  locked?: boolean
}

export function UploadDialog({ open, title, onClose, children, showClose = false, locked = false }: UploadDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && !locked && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[200] bg-black/55" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-1/2 z-[200] max-h-[calc(100dvh-32px)] w-[564px] max-w-[calc(100vw-32px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-[32px] border border-gray-50 bg-white pb-16 pt-16 font-poppins scrollbar-hide"
        >
          {showClose && (
            <Dialog.Close
              aria-label="Close"
              className="focus-ring absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-gray-50 transition-colors hover:bg-gray-50 sm:left-8 sm:top-8"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#525965]">
                <X size={12} color="#fff" strokeWidth={3} aria-hidden />
              </span>
            </Dialog.Close>
          )}
          <Dialog.Title className="px-14 text-center font-raleway text-[28px] font-medium leading-10 text-[#333333] sm:text-[32px]">
            {title}
          </Dialog.Title>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
