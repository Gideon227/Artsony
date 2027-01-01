'use client'

import React, { useState } from 'react'
import Image from 'next/image'
import { motion } from 'framer-motion'
import { INTERESTS } from '@/features/onboarding/data/interests'
import { InterestPill } from '@/features/onboarding/components/interest-pill'
import { Button } from '@/components'
import { useCompleteOnboarding } from '@/hooks/use-auth-mutations'
import AuthFooter from '@/components/layout/auth-footer'

const MIN_INTERESTS = 3

export default function OnboardingPage() {
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const { mutate: complete, isPending } = useCompleteOnboarding()
  const isReady = selectedIds.length >= MIN_INTERESTS

  const toggleInterest = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    )
  }

  const handleSubmit = () => {
    if (!isReady) return
    complete(selectedIds)
  }

  return (
    // Locked to the viewport height, so the page itself never scrolls
    <div className="relative flex h-dvh flex-col overflow-hidden bg-white">

      {/* Mobile: this whole area scrolls. Desktop: only the pills inside it do. */}
      <div className="flex min-h-0 flex-1 flex-col gap-y-12 overflow-y-auto pt-16 lg:gap-y-8 lg:overflow-hidden lg:pt-10">
        <header className="flex w-full shrink-0 justify-center">
          <Image src="/icons/logo.svg" alt="Artsony" width={220} height={56} priority />
        </header>

        <main className="flex w-full shrink-0 flex-col gap-y-8 lg:min-h-0 lg:flex-1 lg:shrink lg:gap-y-4">
          <div className="flex shrink-0 flex-col items-center gap-y-2 px-8 text-center">
            <h1 className="font-raleway text-[32px] font-semibold text-primary-500 leading-10 tracking-wide">
              Let&apos;s Find Your Visual Obsession
            </h1>
            <p className="font-poppins text-gray-500 text-[14px] leading-6 tracking-wide">
              Pick the styles, moods, or mediums that speak to you — we&apos;ll handle the rest.
            </p>
            <p className="font-poppins font-medium text-gray-500 text-[16px] leading-6 tracking-wide">
              Select at least{' '}
              <span className="text-primary-500">{MIN_INTERESTS}</span>{' '}
              Interests to get started
              {selectedIds.length > 0 && (
                <span className="ml-2 text-neutral-400">
                  ({selectedIds.length} selected)
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap content-start justify-center gap-1 px-4 py-6 md:px-8 lg:min-h-0 lg:flex-1 lg:gap-4 lg:overflow-y-auto lg:overscroll-contain">
            {INTERESTS.map((interest, index) => (
              <motion.div
                key={interest.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
              >
                <InterestPill
                  label={interest.label}
                  image={interest.image}
                  isSelected={selectedIds.includes(interest.id)}
                  onToggle={() => toggleInterest(interest.id)}
                />
              </motion.div>
            ))}
          </div>
        </main>
      </div>

      {/* Action bar: always visible */}
      <footer className="flex w-full shrink-0 flex-row items-center justify-end gap-x-6 border-t border-gray-100 bg-white px-8 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] lg:border-t-0 lg:pb-6">
        <div className="flex items-center gap-2 font-poppins font-medium text-[18px] leading-8 tracking-wide">
          <span className="text-gray-500">Selected</span>
          <span className="text-primary-500">({selectedIds.length})</span>
        </div>

        <Button
          variant="primary"
          disabled={!isReady || isPending}
          isLoading={isPending}
          loadingText="Saving your vibe…"
          onClick={handleSubmit}
          className="h-12 px-8 rounded-full font-poppins font-medium"
        >
          Reveal My Vibe
        </Button>
      </footer>

      {/* Desktop footer links */}
      <div className="hidden shrink-0 lg:block w-full mx-auto">
        <AuthFooter />
      </div>
    </div>
  )
}