export type ReturnReasonCode = 'DAMAGED' | 'NOT_AS_DESCRIBED' | 'WRONG_ITEM' | 'CHANGED_MIND' | 'OTHER'

export type ReturnStatus =
  | 'REQUESTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'BOOKING'
  | 'BOOKING_FAILED'
  | 'BOOKED'
  | 'IN_TRANSIT'
  | 'RECEIVED'
  | 'REFUNDED'
  | 'CANCELLED'

export type ReturnIneligibleCode =
  | 'ITEM_NOT_FOUND'
  | 'NOT_YOUR_ITEM'
  | 'NOT_DELIVERED'
  | 'WINDOW_CLOSED'
  | 'RETURN_ALREADY_REQUESTED'
  | 'REFUND_IN_PROGRESS'

export type ReturnEligibility = {
  eligible: boolean
  code?: ReturnIneligibleCode
  window_ends_at: string | null
}

export type OrderReturn = {
  id: string
  order_id: string
  order_item_id: string
  physical_id: string
  status: ReturnStatus
  reason_code: ReturnReasonCode
  reason_text: string
  admin_notes: string | null
  window_ends_at: string
  carrier_name: string | null
  return_shipping_cost: number | null
  currency: string
  tracking_number: string | null
  tracking_url: string | null
  label_url: string | null
  buyer_refund_amount: number | null
  refunded_at: string | null
  created_at: string
  updated_at: string
}

export type RequestReturnInput = {
  physical_id: string
  reason_code: ReturnReasonCode
  reason_text: string
}
