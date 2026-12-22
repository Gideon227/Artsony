import type {
  ShippingQuote,
  ShippingQuoteDestination,
  ShippingQuoteGroup,
  ShippingQuoteIssue,
  ShippingQuoteOption,
  ShippingSelection,
  ShippingTier,
} from '@/types/shipping'

export type SelectedTiers = Record<string, ShippingTier>

export const TIER_LABELS: Record<ShippingTier, string> = {
  STANDARD: 'Standard',
  EXPRESS: 'Express',
  PRIORITY: 'Priority',
}

type DestinationFields = {
  country_code?: string | undefined
  state?: string | undefined
  city?: string | undefined
  postal_code?: string | undefined
}

export function toQuoteDestination(fields: DestinationFields): ShippingQuoteDestination | null {
  const country = fields.country_code?.trim().toUpperCase() ?? ''
  const state = fields.state?.trim() ?? ''
  const city = fields.city?.trim() ?? ''
  const postal = fields.postal_code?.trim() ?? ''

  if (country.length !== 2 || !state || !city) return null
  return { country_code: country, state, city, ...(postal ? { postal_code: postal } : {}) }
}

function defaultTier(group: ShippingQuoteGroup): ShippingTier | null {
  const standard = group.options.find((option) => option.tier === 'STANDARD')
  return (standard ?? group.options[0])?.tier ?? null
}

export function resolveSelections(quote: ShippingQuote | undefined, chosen: SelectedTiers): SelectedTiers {
  if (!quote) return {}

  const resolved: SelectedTiers = {}
  for (const group of quote.groups) {
    const previous = chosen[group.seller_id]
    const stillOffered = previous !== undefined && group.options.some((option) => option.tier === previous)
    const tier = stillOffered ? previous : defaultTier(group)
    if (tier) resolved[group.seller_id] = tier
  }
  return resolved
}

export function selectedOption(group: ShippingQuoteGroup, tier: ShippingTier | undefined): ShippingQuoteOption | null {
  return group.options.find((option) => option.tier === tier) ?? null
}

export function shippingTotal(quote: ShippingQuote, selections: SelectedTiers): number | null {
  let total = 0
  for (const group of quote.groups) {
    const option = selectedOption(group, selections[group.seller_id])
    if (!option) return null
    total += option.total
  }
  return Math.round(total * 100) / 100
}

export function toSelections(quote: ShippingQuote, selections: SelectedTiers): ShippingSelection[] {
  return quote.groups.flatMap((group) => {
    const tier = selections[group.seller_id]
    return tier ? [{ seller_id: group.seller_id, tier }] : []
  })
}

export function isQuoteUsable(quote: ShippingQuote | undefined): quote is ShippingQuote & { quote_id: string } {
  return !!quote && !!quote.quote_id && quote.groups.length > 0 && quote.issues.length === 0
}

export function hasRetryableIssue(issues: readonly ShippingQuoteIssue[]): boolean {
  return issues.some((issue) => issue.retryable)
}

export function describeIssue(issue: ShippingQuoteIssue): string {
  const subject = issue.title ? `"${issue.title}"` : 'An item in your cart'
  switch (issue.code) {
    case 'NOT_SHIPPABLE_TO_COUNTRY':
      return `${subject} can't be shipped to the selected country.`
    case 'SELLER_ADDRESS_INCOMPLETE':
      return `${subject} isn't ready to ship yet. The seller hasn't finished their shipping setup.`
    case 'SHIPPING_DATA_MISSING':
      return `${subject} is missing shipping details, so it can't be quoted right now.`
    case 'NO_RATES_AVAILABLE':
      return `No courier currently serves this route for ${subject}.`
    case 'RATES_UNAVAILABLE':
      return `Shipping rates for ${subject} are temporarily unavailable.`
  }
}

export function formatEta(days: number): string {
  const safe = Math.max(1, Math.round(days))
  return `${safe} ${safe === 1 ? 'day' : 'days'}`
}

export function formatMoney(amount: number, currency: string): string {
  return `$ ${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`
}
