import { useMemo } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { shippingService } from '@/services/shipping.service'
import { HttpError } from '@/lib/api-client'
import type { AddressValidationInput, ShippingQuoteInput } from '@/types/shipping'

const REFRESH_LEAD_MS = 60_000
const MIN_REFRESH_MS = 5_000
const MAX_RETRIES = 2

export function useShippingQuote(input: ShippingQuoteInput | null) {
  const queryKey = useMemo(
    () => [
      'shipping-quote',
      input ? [...input.cart_item_ids].sort() : null,
      input?.shipping_address_id ?? input?.shipping_address ?? null,
    ],
    [input],
  )

  return useQuery({
    queryKey,
    queryFn: () => {
      if (!input) throw new Error('Shipping quote requested without input')
      return shippingService.quote(input).then((response) => response.data)
    },
    enabled: input !== null && input.cart_item_ids.length > 0,
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    refetchOnReconnect: 'always',
    refetchInterval: (query) => {
      const expiresAt = query.state.data?.expires_at
      if (!expiresAt) return false
      return Math.max(Date.parse(expiresAt) - Date.now() - REFRESH_LEAD_MS, MIN_REFRESH_MS)
    },
    retry: (failureCount, error) =>
      error instanceof HttpError && error.statusCode < 500 ? false : failureCount < MAX_RETRIES,
  })
}

export function useValidateShippingAddress() {
  return useMutation({
    mutationFn: (input: AddressValidationInput) =>
      shippingService.validateAddress(input).then((response) => response.data),
  })
}
