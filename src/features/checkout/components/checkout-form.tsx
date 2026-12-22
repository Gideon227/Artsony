'use client'

import { useCallback, useMemo, useRef, useState } from 'react'
import { useZodForm } from '@/lib/form'
import { HttpError } from '@/lib/api-client'
import { useAuthStore, selectUser } from '@/store'
import { useCheckout } from '@/hooks/use-order'
import { useShippingQuote } from '@/hooks/use-shipping-quote'
import { useDebouncedValue } from '@/hooks/queries/use-debounce'
import type { CartItemWithArtwork } from '@/types/cart'
import type { CheckoutInput, ShippingAddressSnapshot } from '@/types/order'
import type { ShippingQuoteDestination, ShippingTier } from '@/types/shipping'
import { createCheckoutInfoSchema, type CheckoutInfoInput } from '../schemas/shipping-info.schema'
import {
  isQuoteUsable,
  resolveSelections,
  shippingTotal,
  toQuoteDestination,
  toSelections,
  type SelectedTiers,
} from '@/features/checkout/lib/shipping-options'
import { CheckoutItemTable } from './checkout-item-table'
import { CheckoutItemList } from './checkout-item-list'
import { ShippingInformationForm } from './shipping-information-form'
import { DeliveryOptions, type DeliveryOptionsStatus } from './delivery-options'
import { CheckoutSummary, type ShippingFeeState } from './checkout-summary'

const QUOTE_DEBOUNCE_MS = 600
const STALE_QUOTE_CODES = new Set([
  'QUOTE_EXPIRED',
  'QUOTE_MISMATCH',
  'QUOTE_INCOMPLETE',
  'SHIPPING_SELECTION_REQUIRED',
  'INVALID_SHIPPING_TIER',
])

export function CheckoutForm({ items }: { items: CartItemWithArtwork[] }) {
  const user = useAuthStore(selectUser)
  const hasPhysical = items.some((i) => i.artwork.artwork_format === 'PHYSICAL')
  const { mutate: checkout, isPending } = useCheckout()

  const schema = useMemo(() => createCheckoutInfoSchema(hasPhysical), [hasPhysical])

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useZodForm<CheckoutInfoInput>(schema, {
    defaultValues: {
      full_name: user?.displayName ?? '',
      email: user?.email ?? '',
      phone_dial_code: '',
      phone: '',
      address_line_1: '',
      address_line_2: '',
      city: '',
      state: '',
      postal_code: '',
      country_code: 'NG',
      save_address: false,
    },
  })

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price_at_add * item.quantity, 0),
    [items],
  )
  const currency = items[0]?.currency_at_add ?? 'USD'

  const [countryCode, state, city, postalCode] = watch(['country_code', 'state', 'city', 'postal_code'])
  const destinationKey = useMemo(() => {
    const destination = toQuoteDestination({
      country_code: countryCode,
      state,
      city,
      postal_code: postalCode,
    })
    return destination ? JSON.stringify(destination) : ''
  }, [countryCode, state, city, postalCode])

  const settledKey = useDebouncedValue(destinationKey, QUOTE_DEBOUNCE_MS)
  const isSettling = destinationKey !== settledKey

  const cartItemIds = useMemo(() => items.map((item) => item.id), [items])
  const quoteInput = useMemo(
    () =>
      hasPhysical && settledKey
        ? {
            cart_item_ids: cartItemIds,
            shipping_address: JSON.parse(settledKey) as ShippingQuoteDestination,
          }
        : null,
    [hasPhysical, settledKey, cartItemIds],
  )

  const quoteQuery = useShippingQuote(quoteInput)
  const quote = quoteQuery.data
  const refetchQuote = quoteQuery.refetch

  const [chosen, setChosen] = useState<SelectedTiers>({})
  const selections = useMemo(() => resolveSelections(quote, chosen), [quote, chosen])
  const handleSelect = useCallback((sellerId: string, tier: ShippingTier) => {
    setChosen((previous: any) => ({ ...previous, [sellerId]: tier }))
  }, [])
  const handleRetry = useCallback(() => {
    void refetchQuote()
  }, [refetchQuote])

  const usableQuote = isQuoteUsable(quote) ? quote : null
  const shippingAmount = usableQuote ? shippingTotal(usableQuote, selections) : null

  let optionsStatus: DeliveryOptionsStatus = 'ready'
  if (!settledKey && !destinationKey) optionsStatus = 'needs-address'
  else if (!quote && quoteQuery.isError && !quoteQuery.isFetching) optionsStatus = 'error'
  else if (!quote) optionsStatus = 'loading'

  let shippingState: ShippingFeeState = { status: 'idle' }
  if (hasPhysical) {
    if (shippingAmount !== null) shippingState = { status: 'ready', amount: shippingAmount }
    else if (optionsStatus === 'loading') shippingState = { status: 'loading' }
    else if (optionsStatus === 'error') shippingState = { status: 'error' }
  }

  const quoteError = quoteQuery.error
  const errorMessage =
    quoteError instanceof HttpError && quoteError.statusCode < 500 ? quoteError.message : undefined

  const attempt = useRef<{ fingerprint: string; key: string } | null>(null)
  const idempotencyKeyFor = (fingerprint: string): string => {
    if (attempt.current?.fingerprint !== fingerprint) {
      attempt.current = { fingerprint, key: crypto.randomUUID() }
    }
    return attempt.current.key
  }

  const shippingReady =
    !hasPhysical || (usableQuote !== null && shippingAmount !== null && !quoteQuery.isFetching && !isSettling)

  const onSubmit = handleSubmit((values) => {
    if (hasPhysical && (!usableQuote || shippingAmount === null)) return

    const phone = [values.phone_dial_code, values.phone].filter(Boolean).join(' ').slice(0, 30)

    const shippingAddress: Partial<ShippingAddressSnapshot> = hasPhysical
      ? {
          full_name: values.full_name,
          phone,
          address_line_1: values.address_line_1 ?? '',
          address_line_2: values.address_line_2 || null,
          city: values.city ?? '',
          state: values.state ?? '',
          postal_code: values.postal_code ?? '',
          country_code: (values.country_code ?? '').toUpperCase(),
        }
      : { full_name: values.full_name, phone }

    const shippingFields =
      hasPhysical && usableQuote
        ? { shipping_quote_id: usableQuote.quote_id, shipping_selections: toSelections(usableQuote, selections) }
        : {}

    const body = {
      cart_item_ids: cartItemIds,
      shipping_address: shippingAddress as ShippingAddressSnapshot,
      ...(hasPhysical && { save_address: values.save_address ?? false }),
      ...shippingFields,
    }

    const payload: CheckoutInput = {
      ...body,
      idempotency_key: idempotencyKeyFor(JSON.stringify(body)),
    }

    checkout(payload, {
      onError: (error) => {
        if (error instanceof HttpError && error.code && STALE_QUOTE_CODES.has(error.code)) {
          void refetchQuote()
        }
      },
    })
  })

  return (
    <div className="flex flex-col gap-6 px-4 pb-10 lg:gap-10 lg:px-8 lg:pb-16">
      <CheckoutItemList items={items} className="lg:hidden" />
      <CheckoutItemTable items={items} className="hidden lg:flex" />

      <div
        className={
          hasPhysical
            ? 'grid grid-cols-1 gap-6 lg:grid-cols-3'
            : 'grid grid-cols-1 gap-6 lg:grid-cols-2'
        }
      >
        <ShippingInformationForm
          register={register}
          control={control}
          errors={errors}
          setValue={setValue}
          requiresShipping={hasPhysical}
        />

        {hasPhysical && (
          <DeliveryOptions
            status={optionsStatus}
            quote={quote}
            selections={selections}
            isRefreshing={quoteQuery.isFetching || isSettling}
            errorMessage={errorMessage}
            onSelect={handleSelect}
            onRetry={handleRetry}
          />
        )}

        <CheckoutSummary
          subtotal={subtotal}
          currency={currency}
          shipping={shippingState}
          hasPhysical={hasPhysical}
          isSubmitting={isPending}
          canSubmit={items.length > 0 && shippingReady}
          onSubmit={onSubmit}
        />
      </div>
    </div>
  )
}
