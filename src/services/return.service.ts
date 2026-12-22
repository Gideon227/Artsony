import { apiClient } from '@/lib/api-client'
import type { OrderReturn, RequestReturnInput, ReturnEligibility } from '@/types/return'

export const returnService = {
  eligibility: (physicalId: string) =>
    apiClient.get<{ success: true; data: ReturnEligibility }>(`/api/returns/eligibility/${physicalId}`),

  request: (input: RequestReturnInput) => apiClient.post<{ success: true; data: OrderReturn }>('/api/returns', input),

  mine: () => apiClient.get<{ success: true; data: OrderReturn[] }>('/api/returns/mine'),

  cancel: (returnId: string) => apiClient.post<{ success: true }>(`/api/returns/${returnId}/cancel`),
}
