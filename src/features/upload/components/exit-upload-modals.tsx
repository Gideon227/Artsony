'use client'

import { Loader2 } from 'lucide-react'
import { UploadDialog } from './upload-dialog'

// Copy is taken verbatim from the Figma export.
const BODY = [
  'This action can’t be undone once confirmed, and the buyer will be refunded automatically.',
  'Frequent cancellations may affect your seller performance.',
] as const

interface ExitUploadModalProps {
  open: boolean
  isSaving: boolean
  onClose: () => void
  onSaveDraft: () => void
  onDiscard: () => void
}

function ExitUploadModal({ title, open, isSaving, onClose, onSaveDraft, onDiscard }: ExitUploadModalProps & { title: string }) {
  return (
    <UploadDialog open={open} title={title} onClose={onClose} locked={isSaving}>
      <div className="mt-12 flex flex-col gap-2 px-6 text-center text-xs leading-4 text-[#525965]">
        {BODY.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
      <div className="mt-12 grid gap-5 px-6 sm:grid-cols-2 sm:px-10">
        <button
          type="button"
          onClick={onSaveDraft}
          disabled={isSaving}
          aria-busy={isSaving}
          className="focus-ring flex h-12 items-center justify-center gap-2 rounded-full bg-primary-500 text-sm font-medium text-white transition-colors hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving && <Loader2 size={16} className="animate-spin" aria-hidden />}
          Save as Draft
        </button>
        <button
          type="button"
          onClick={onDiscard}
          disabled={isSaving}
          className="focus-ring flex h-12 items-center justify-center rounded-full border border-primary-500 text-sm font-medium text-primary-500 transition-colors hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Discard
        </button>
      </div>
    </UploadDialog>
  )
}

export function SaveToDraftModal(props: ExitUploadModalProps) {
  return <ExitUploadModal title="Save to Draft?" {...props} />
}

export function UploadingArtworkModal(props: ExitUploadModalProps) {
  return <ExitUploadModal title="Uploading Artwork" {...props} />
}
