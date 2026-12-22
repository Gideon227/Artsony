import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { returnService } from '@/services/return.service'
import type { RequestReturnInput } from '@/types/return'

const RETURNS_KEY = ['returns'] as const

export function useReturnEligibility(physicalId: string | null) {
  return useQuery({
    queryKey: [...RETURNS_KEY, 'eligibility', physicalId],
    queryFn: () => returnService.eligibility(physicalId as string).then((response) => response.data),
    enabled: physicalId !== null,
    staleTime: 30_000,
  })
}

export function useMyReturns() {
  return useQuery({
    queryKey: [...RETURNS_KEY, 'mine'],
    queryFn: () => returnService.mine().then((response) => response.data),
    staleTime: 30_000,
  })
}

export function useRequestReturn() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: RequestReturnInput) => returnService.request(input).then((response) => response.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: RETURNS_KEY }),
  })
}

export function useCancelReturn() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (returnId: string) => returnService.cancel(returnId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: RETURNS_KEY }),
  })
}
