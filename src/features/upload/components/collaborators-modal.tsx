'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Loader2, Minus, Plus } from 'lucide-react'
import { useUserSearch } from '@/hooks/use-user'
import type { PublicProfileSummary } from '@/services/user.service'
import { cn } from '@/utils'
import { UploadDialog } from './upload-dialog'

export interface Collaborator {
  id: string
  user: PublicProfileSummary | null
}

interface CollaboratorsModalProps {
  initial: Collaborator[]
  ownerId?: string
  max: number
  onClose: () => void
  onSave: (collaborators: Collaborator[]) => void
}

const FALLBACK_AVATAR = '/images/image-avatar.svg'

export const displayNameOf = (user: PublicProfileSummary) => user.profile?.display_name?.trim() || user.username

function CollaboratorAvatar({ user, size }: { user: PublicProfileSummary | null; size: 40 | 56 }) {
  const [failed, setFailed] = useState(false)
  const src = (!failed && user?.profile?.avatar_url) || FALLBACK_AVATAR

  return (
    <span
      className="relative shrink-0 overflow-hidden rounded-full border border-gray-50 bg-gray-50"
      style={{ width: size, height: size }}
    >
      <Image src={src} alt="" fill sizes={`${size}px`} onError={() => setFailed(true)} className="object-cover" />
    </span>
  )
}

function RoundAction({ kind, label, disabled, onClick }: { kind: 'add' | 'remove'; label: string; disabled?: boolean; onClick: () => void }) {
  const Icon = kind === 'add' ? Plus : Minus
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="focus-ring flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-500 transition-colors hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-primary-500">
        <Icon size={12} strokeWidth={3} aria-hidden />
      </span>
    </button>
  )
}

const sameIds = (a: Collaborator[], b: Collaborator[]) =>
  a.length === b.length && a.every((item, index) => item.id === b[index]?.id)

export function CollaboratorsModal({ initial, ownerId, max, onClose, onSave }: CollaboratorsModalProps) {
  const [selected, setSelected] = useState(initial)
  const [query, setQuery] = useState('')
  const { results, isSearching, isError, hasMinLength, retry } = useUserSearch(query)

  const matches = results.filter((user) => user.id !== ownerId && !selected.some((item) => item.id === user.id))
  const atMax = selected.length >= max
  const isOpenBox = query.trim().length > 0
  const isDirty = !sameIds(selected, initial)

  const add = (user: PublicProfileSummary) => {
    if (atMax) return
    setSelected((current) => [...current, { id: user.id, user }])
    setQuery('')
  }

  const status = !hasMinLength
    ? 'Type at least 2 characters to search'
    : isSearching && matches.length === 0
      ? 'Searching…'
      : !isError && matches.length === 0
        ? `No users found for “${query.trim()}”`
        : atMax
          ? `Maximum of ${max} collaborators reached`
          : null

  return (
    <UploadDialog open title="Collaborators" onClose={onClose} showClose>
      <div
        className={cn(
          'mx-6 mt-12 border border-gray-50 bg-white ring-2 ring-primary-500 ring-offset-2 sm:mx-10',
          isOpenBox ? 'rounded-[32px] pb-2.5' : 'rounded-full',
        )}
      >
        <label className={cn('flex items-center gap-4', isOpenBox ? 'h-14 px-6' : 'h-[46px] pl-[25px] pr-6')}>
          {!isOpenBox && <Image src="/icons/magnifier-red.svg" width={20} height={20} alt="" aria-hidden />}
          <span className="sr-only">Search by username</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Enter Username"
            autoComplete="off"
            className="h-full w-full min-w-0 bg-transparent text-base text-[#525965] outline-none placeholder:text-[#525965] sm:text-sm"
          />
        </label>

        {isOpenBox && (
          <div className="max-h-[224px] overflow-y-auto overscroll-contain" aria-live="polite">
            {hasMinLength && isError && (
              <p className="px-6 py-3 text-xs text-error-500" role="alert">
                Couldn’t search right now.{' '}
                <button type="button" onClick={retry} className="font-medium underline">
                  Try again
                </button>
              </p>
            )}
            {status && (
              <p className="flex items-center gap-2 px-6 py-3 text-xs text-gray-400">
                {hasMinLength && isSearching && <Loader2 size={14} className="animate-spin" aria-hidden />}
                {status}
              </p>
            )}
            <ul>
              {hasMinLength &&
                matches.map((user) => (
                  <li key={user.id} className="flex h-14 items-center gap-4 px-6">
                    <CollaboratorAvatar user={user} size={40} />
                    <span className="min-w-0 flex-1 truncate text-sm text-[#04262D]">{displayNameOf(user)}</span>
                    <RoundAction kind="add" label={`Add ${displayNameOf(user)}`} disabled={atMax} onClick={() => add(user)} />
                  </li>
                ))}
            </ul>
          </div>
        )}
      </div>

      {!isOpenBox && selected.length > 0 && (
        <ul
          aria-label="Selected collaborators"
          className="mx-4 mt-12 max-h-[290px] overflow-y-auto overscroll-contain rounded-[32px] border border-gray-50 sm:mx-7"
        >
          {selected.map(({ id, user }) => {
            const name = user ? displayNameOf(user) : 'User unavailable'
            return (
              <li key={id} className="flex h-[72px] items-center gap-2 pl-2 pr-4">
                <CollaboratorAvatar user={user} size={56} />
                <span className="min-w-0 flex-1 truncate text-base font-medium text-[#04262D]">{name}</span>
                <RoundAction
                  kind="remove"
                  label={`Remove ${name}`}
                  onClick={() => setSelected((current) => current.filter((item) => item.id !== id))}
                />
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-12 flex justify-center">
        <button
          type="button"
          disabled={!isDirty}
          onClick={() => onSave(selected)}
          className="focus-ring h-12 w-[200px] rounded-full bg-primary-500 text-sm font-medium text-white transition-colors hover:bg-primary-600 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-400"
        >
          Save
        </button>
      </div>
    </UploadDialog>
  )
}
