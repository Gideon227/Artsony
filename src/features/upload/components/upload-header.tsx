'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components'
import { useArtworkStore } from '@/store/artwork.store'
import { SaveToDraftModal } from './exit-upload-modals'

interface Props {
    steps: string;
    number: string;
    onSaveAndExit: () => void | Promise<unknown>
}

const UploadHeader = ({ steps, number, onSaveAndExit }: Props) => {
    const clearDraft = useArtworkStore((state) => state.clearDraft)
    const router = useRouter()
    const [isExitOpen, setIsExitOpen] = useState(false)
    const [isSaving, setIsSaving] = useState(false)

    const saveDraft = async () => {
        if (isSaving) return
        setIsSaving(true)
        try {
            await onSaveAndExit()
        } finally {
            setIsSaving(false)
            setIsExitOpen(false)
        }
    }

    const discard = () => {
        clearDraft()
        router.push('/profile')
    }

    return (
        <div className='flex justify-between px-6 py-4 items-center border-b border-gray-50'>
            <div className='flex gap-4 items-center'>
                <h6 className='font-raleway font-semibold text-primary-500 text-h5 leading-8 tracking-wide'>Step</h6>
                <h6 className='font-raleway font-semibold text-primary-500 text-h5 leading-8 tracking-wide'>
                    {number}<span className='text-gray-500'>/{steps}</span>
                </h6>
            </div>

            <div className='flex gap-4 items-center'>
                <Button
                    variant="outline"
                    className='py-3 px-6 leading-6 text-sm font-medium'
                    onClick={saveDraft}
                    disabled={isSaving}
                    aria-busy={isSaving}
                >
                    {isSaving && <Loader2 size={16} className='mr-2 animate-spin' aria-hidden />}
                    Save Draft
                </Button>
                <button
                    type="button"
                    onClick={() => setIsExitOpen(true)}
                    disabled={isSaving}
                    aria-label='Exit upload'
                    className='focus-ring border border-gray-50 rounded-full p-2 hover:bg-gray-50 transition-colors disabled:cursor-not-allowed disabled:opacity-50'
                >
                    <Image src='/icons/cancel.svg' width={20} height={20} alt='' />
                </button>
            </div>

            <SaveToDraftModal
                open={isExitOpen}
                isSaving={isSaving}
                onClose={() => setIsExitOpen(false)}
                onSaveDraft={saveDraft}
                onDiscard={discard}
            />
        </div>
    )
}

export default UploadHeader
