import { apiClient } from '@/lib/api-client'
import type {
  AddressValidationInput,
  AddressValidationResult,
  ShippingQuote,
  ShippingQuoteInput,
} from '@/types/shipping'

export const shippingService = {
  quote: (input: ShippingQuoteInput) =>
    apiClient.post<{ success: true; data: ShippingQuote }>('/api/shipping/quote', input),

  validateAddress: (input: AddressValidationInput) =>
    apiClient.post<{ success: true; data: AddressValidationResult }>('/api/shipping/validate-address', input),
}
