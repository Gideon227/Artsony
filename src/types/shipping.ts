export type ShippingTier = 'STANDARD' | 'EXPRESS' | 'PRIORITY'

export type ShippingQuoteOption = {
  tier: ShippingTier
  carrier_name: string
  carrier_slug: string
  carrier_logo: string | null
  service_name: string | null
  amount: number
  insurance_fee: number
  total: number
  currency: string
  delivery_eta_days: number
  delivery_time: string | null
  includes_remote_area_fee: number | null
}

export type ShippingQuoteGroup = {
  seller_id: string
  seller_name: string
  items: Array<{ artwork_id: string; title: string; quantity: number }>
  insured: boolean
  declared_value: number
  options: ShippingQuoteOption[]
}

export type ShippingQuoteIssueCode =
  | 'SHIPPING_DATA_MISSING'
  | 'NOT_SHIPPABLE_TO_COUNTRY'
  | 'SELLER_ADDRESS_INCOMPLETE'
  | 'NO_RATES_AVAILABLE'
  | 'RATES_UNAVAILABLE'

export type ShippingQuoteIssue = {
  code: ShippingQuoteIssueCode
  seller_id: string
  artwork_id?: string
  title?: string
  retryable: boolean
}

export type ShippingQuote = {
  quote_id: string | null
  requires_shipping: boolean
  currency: string
  expires_at: string | null
  groups: ShippingQuoteGroup[]
  issues: ShippingQuoteIssue[]
}

export type ShippingQuoteDestination = {
  country_code: string
  state: string
  city: string
  postal_code?: string
}

export type ShippingQuoteInput = {
  cart_item_ids: string[]
  shipping_address_id?: string
  shipping_address?: ShippingQuoteDestination
}

export type ShippingSelection = {
  seller_id: string
  tier: ShippingTier
}

export type AddressValidationStatus = 'valid' | 'corrected' | 'invalid' | 'skipped' | 'unavailable'

export type AddressValidationResult = {
  status: AddressValidationStatus
  reason?: 'COUNTRY_NOT_SUPPORTED' | 'POSTAL_CODE_REQUIRED'
  suggestion?: { line1?: string; city?: string; postal_code?: string; country_code?: string }
  messages: Array<{ code: string; field?: string; severity?: string; message: string }>
}

export type AddressValidationInput = {
  country_code: string
  state: string
  city: string
  line1: string
  line2?: string
  postal_code?: string
}
