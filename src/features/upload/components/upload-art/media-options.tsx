import Image from 'next/image'
import type { ModalKind } from './types'

export interface MediaOption {
  modal: ModalKind
  label: string
  iconSrc: string
}

export const MEDIA_OPTIONS: MediaOption[] = [
  { modal: 'image', label: 'Image', iconSrc: '/icons/image.svg' },
  { modal: 'embed', label: 'Embed', iconSrc: '/icons/code-square.svg' },
  { modal: 'video', label: 'Video/Audio', iconSrc: '/icons/video.svg' },
  { modal: '3d', label: '3D', iconSrc: '/icons/box.svg' },
]

export function MediaIcon({ option, size }: { option: MediaOption; size: number }) {
  return <Image src={option.iconSrc} width={size} height={size} alt="" aria-hidden />
}
