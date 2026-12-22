'use client'

import { Check } from 'lucide-react'
import { cn } from '@/utils'
import { Skeleton } from '@/components/ui/skeleton'
import { DynamicTooltip } from '@/components/ui/dynamic-tooltip'
import type { ShippingQuote, ShippingQuoteGroup, ShippingTier } from '@/types/shipping'
import {
  TIER_LABELS,
  describeIssue,
  formatEta,
  formatMoney,
  hasRetryableIssue,
  type SelectedTiers,
} from '@/features/checkout/lib/shipping-options'

export type DeliveryOptionsStatus = 'needs-address' | 'loading' | 'error' | 'ready'

type Props = {
  status: DeliveryOptionsStatus
  quote: ShippingQuote | undefined
  selections: SelectedTiers
  isRefreshing: boolean
  errorMessage: string | undefined
  onSelect: (sellerId: string, tier: ShippingTier) => void
  onRetry: () => void
}

const messageClass = 'font-poppins text-body-xs leading-5 text-gray-200'
const retryClass =
  'self-start font-poppins text-body-xs font-medium text-primary-500 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 disabled:opacity-50'

function OptionSkeletons() {
  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <Skeleton key={index} className="h-12 w-full rounded-full" />
      ))}
    </div>
  )
}

function RetryButton({ onRetry, disabled }: { onRetry: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onRetry} disabled={disabled} className={retryClass}>
      Try again
    </button>
  )
}

function OptionGroup({
  group,
  selected,
  showSeller,
  disabled,
  onSelect,
}: {
  group: ShippingQuoteGroup
  selected: ShippingTier | undefined
  showSeller: boolean
  disabled: boolean
  onSelect: (tier: ShippingTier) => void
}) {
  return (
    <div className="flex flex-col gap-3">
      {showSeller && (
        <p className="font-poppins text-body-xs font-medium text-heading">
          Shipping from {group.seller_name}
        </p>
      )}

      <div
        role="radiogroup"
        aria-label={`Delivery speed for ${group.seller_name}`}
        aria-busy={disabled}
        className="flex flex-col gap-3"
      >
        {group.options.map((option) => {
          const isSelected = selected === option.tier
          return (
            <button
              type="button"
              role="radio"
              aria-checked={isSelected}
              key={option.tier}
              disabled={disabled}
              onClick={() => onSelect(option.tier)}
              className={cn(
                'flex cursor-pointer items-center justify-between gap-3 rounded-full border px-3 py-3 text-left transition-colors',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500',
                'disabled:cursor-not-allowed disabled:opacity-60',
                isSelected
                  ? 'border-primary-500 ring-1 ring-primary-500'
                  : 'border-gray-50 hover:border-gray-100',
              )}
            >
              <span className="flex min-w-0 items-center gap-3">
                <span
                  className={cn(
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                    isSelected ? 'border-primary-500 bg-primary-500' : 'border-gray-100 bg-white',
                  )}
                >
                  {isSelected && <Check className="h-3.5 w-3.5 text-white" strokeWidth={4} />}
                </span>
                <span className="font-poppins text-body-xs font-medium text-body">
                  {TIER_LABELS[option.tier]}
                </span>
                <span className="truncate font-poppins text-body-xxs leading-4 text-gray-200">
                  ({option.carrier_name} · {formatEta(option.delivery_eta_days)})
                </span>
              </span>
              <span className="shrink-0 font-poppins text-body-xs font-medium text-primary-500">
                {formatMoney(option.total, option.currency)}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function DeliveryOptions({
  status,
  quote,
  selections,
  isRefreshing,
  errorMessage,
  onSelect,
  onRetry,
}: Props) {
  const groups = quote?.groups ?? []
  const issues = quote?.issues ?? []

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-gray-50 p-5 lg:p-6">
      <div className="flex items-center gap-2">
        <h2 className="font-raleway text-h6 font-semibold text-heading">Delivery Options</h2>
        <DynamicTooltip content="Delivery times are estimated and may vary by carrier." />
      </div>

      <p className="font-poppins text-body-xxs leading-4 tracking-wide text-gray-200 lg:text-body-xs lg:leading-5">
        Shipments are fulfilled by trusted third-party couriers (e.g., DHL, UPS, FedEx) through
        Artsony&apos;s logistics partners. Delivery times are estimated and may vary by carrier.
        Learn more by visiting{' '}
        <a href="/shipping-policy" className="font-medium text-primary-500 underline">
          Artsony Shipping Policy
        </a>
        .
      </p>

      <div aria-live="polite" className="flex flex-col gap-4">
        {status === 'needs-address' && (
          <p className={messageClass}>Enter your delivery address to see shipping options.</p>
        )}

        {status === 'loading' && <OptionSkeletons />}

        {status === 'error' && (
          <div role="alert" className="flex flex-col gap-2">
            <p className={messageClass}>
              {errorMessage ?? "We couldn't load shipping options right now."}
            </p>
            <RetryButton onRetry={onRetry} />
          </div>
        )}

        {status === 'ready' && (
          <>
            {groups.map((group) => (
              <OptionGroup
                key={group.seller_id}
                group={group}
                selected={selections[group.seller_id]}
                showSeller={groups.length > 1}
                disabled={isRefreshing}
                onSelect={(tier) => onSelect(group.seller_id, tier)}
              />
            ))}

            {issues.length > 0 && (
              <div role="alert" className="flex flex-col gap-2">
                {issues.map((issue, index) => (
                  <p key={`${issue.seller_id}-${issue.artwork_id ?? index}`} className={messageClass}>
                    {describeIssue(issue)}
                  </p>
                ))}
                {hasRetryableIssue(issues) ? (
                  <RetryButton onRetry={onRetry} disabled={isRefreshing} />
                ) : (
                  <p className={messageClass}>Remove the item from your cart to continue.</p>
                )}
              </div>
            )}

            {groups.length === 0 && issues.length === 0 && (
              <div role="alert" className="flex flex-col gap-2">
                <p className={messageClass}>No shipping options are available for this address.</p>
                <RetryButton onRetry={onRetry} disabled={isRefreshing} />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
