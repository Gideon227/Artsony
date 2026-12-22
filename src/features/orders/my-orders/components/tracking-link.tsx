import { cn } from '@/utils'

function safeHttpsUrl(url: string | null | undefined): string | null {
  if (!url) return null
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' ? parsed.toString() : null
  } catch {
    return null
  }
}

type Props = {
  trackingId: string
  trackingUrl: string | null | undefined
  className?: string
}

export function TrackingLink({ trackingId, trackingUrl, className }: Props) {
  const href = safeHttpsUrl(trackingUrl)
  if (!href) return <>{trackingId}</>

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Track shipment ${trackingId} (opens in a new tab)`}
      className={cn(
        'underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500',
        className,
      )}
    >
      {trackingId}
    </a>
  )
}
