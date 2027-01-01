'use client'

import React, { useMemo, useState } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { useArtworkStore } from '@/store/artwork.store'
import { AssetMedia } from '../asset-block'
import { buildAssetKeys } from '../asset-keys'
import { AssetToolbar } from '../asset-toolbar'
import { MEDIA_OPTIONS, MediaIcon } from '../media-options'
import { MediaModalHost } from '../media-modal-host'
import { ModalBackdrop } from '../modals/modal-primitives'
import { DeleteMediaModal } from '../modals/confirm-modals'
import type { DraftAsset, ModalKind } from '../types'
import { GalleryStrip } from './gallery-strip'
import {
  buildStrip,
  clampSlots,
  resolveSelection,
  slotsAfterDelete,
  slotsAfterDismiss,
  slotsAfterFill,
  type EmptySlot,
  type GallerySelection,
} from './slots'

const EMPTY_ASSETS: DraftAsset[] = []

const TOOLBAR = 'rounded-3xl [&_button:disabled]:opacity-100'

interface GalleryItem {
  asset: DraftAsset
  realIndex: number
}

const toGalleryItems = (assets: DraftAsset[]): GalleryItem[] =>
  assets.flatMap((asset, realIndex) => (asset.is_file ? [] : [{ asset, realIndex }]))

function realIndexFor(items: GalleryItem[], position: number): number {
  if (position < items.length) return items[position]!.realIndex
  const last = items[items.length - 1]
  return last ? last.realIndex + 1 : 0
}

const UploadArtGallery = () => {
  const assets = useArtworkStore((s) => s.draft.assets) ?? EMPTY_ASSETS
  const insertDraftAssets = useArtworkStore((s) => s.insertDraftAssets)
  const reorderDraftAssets = useArtworkStore((s) => s.reorderDraftAssets)
  const removeDraftAsset = useArtworkStore((s) => s.removeDraftAsset)

  const [slots, setSlots] = useState<EmptySlot[]>([])
  const [requested, setRequested] = useState<GallerySelection>({ kind: 'asset', index: 0 })
  const [modal, setModal] = useState<ModalKind | null>(null)
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null)

  const items = useMemo(() => toGalleryItems(assets), [assets])
  const media = useMemo(() => items.map((item) => item.asset), [items])
  const activeSlots = useMemo(() => clampSlots(slots, items.length), [slots, items.length])
  const strip = useMemo(() => buildStrip(items.length, activeSlots), [items.length, activeSlots])
  const assetKeys = useMemo(() => buildAssetKeys(media), [media])

  const selection = resolveSelection(requested, items.length, activeSlots)
  const current = selection.kind === 'asset' ? items[selection.index] : undefined

  const handleAssets = (incoming: DraftAsset[]) => {
    const latest = toGalleryItems(useArtworkStore.getState().draft.assets ?? [])
    const slot = selection.kind === 'empty' ? activeSlots.find((item) => item.id === selection.id) : undefined
    const position = slot ? Math.min(slot.at, latest.length) : latest.length

    insertDraftAssets(realIndexFor(latest, position), incoming)
    if (slot) setSlots(slotsAfterFill(activeSlots, slot.id, incoming.length))
    setRequested({ kind: 'asset', index: position })
  }

  const confirmDelete = () => {
    const item = deleteIndex === null ? undefined : items[deleteIndex]
    if (item && deleteIndex !== null) {
      const id = uuidv4()
      removeDraftAsset(item.realIndex)
      setSlots(slotsAfterDelete(activeSlots, deleteIndex, id))
      setRequested({ kind: 'empty', id })
    }
    setDeleteIndex(null)
  }

  const move = (to: number) => {
    const destination = items[to]
    if (!current || !destination) return
    reorderDraftAssets(current.realIndex, destination.realIndex)
    setRequested({ kind: 'asset', index: to })
  }

  return (
    <>
      <div className="flex w-full flex-col gap-5">
        <div className="relative aspect-[912/680] min-h-[360px] w-full overflow-hidden rounded-[32px] border border-gray-50 bg-white bg-[url('/images/upload-bg.png')] bg-repeat">
          <AssetToolbar
            hideDelete
            className={TOOLBAR}
            onMoveUp={selection.kind === 'asset' && selection.index > 0 ? () => move(selection.index - 1) : undefined}
            onMoveDown={
              selection.kind === 'asset' && selection.index < items.length - 1 ? () => move(selection.index + 1) : undefined
            }
          />

          {current && selection.kind === 'asset' ? (
            <div key={assetKeys[selection.index]} className="absolute inset-0 [&_img]:object-contain [&_video]:object-contain">
              <AssetMedia asset={current.asset} alt={`Artwork media ${selection.index + 1}`} fill />
            </div>
          ) : (
            <div role="group" aria-label="Add media" className="flex h-full items-center justify-center py-4 pl-[88px] pr-2 sm:px-[88px]">
              <div className="grid grid-cols-2 gap-6 sm:gap-8 lg:flex lg:items-start">
                {MEDIA_OPTIONS.map((option) => (
                  <button
                    key={option.modal}
                    type="button"
                    onClick={() => setModal(option.modal)}
                    className="focus-ring group flex cursor-pointer flex-col items-center gap-2 transition-opacity hover:opacity-80"
                  >
                    <span className="flex h-20 w-20 items-center justify-center rounded-full bg-gray-800 transition-transform group-hover:scale-105">
                      <MediaIcon option={option} size={32} />
                    </span>
                    <span className="font-poppins text-base leading-6 text-black">{option.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <GalleryStrip
          assets={media}
          assetKeys={assetKeys}
          items={strip}
          selection={selection}
          onSelect={setRequested}
          onDeleteAsset={setDeleteIndex}
          onDismissSlot={(id) => setSlots(slotsAfterDismiss(activeSlots, id))}
        />
      </div>

      {deleteIndex !== null && (
        <ModalBackdrop onClose={() => setDeleteIndex(null)}>
          <DeleteMediaModal onClose={() => setDeleteIndex(null)} onConfirm={confirmDelete} />
        </ModalBackdrop>
      )}

      <MediaModalHost modal={modal} onClose={() => setModal(null)} onAssets={handleAssets} />
    </>
  )
}

export default UploadArtGallery
