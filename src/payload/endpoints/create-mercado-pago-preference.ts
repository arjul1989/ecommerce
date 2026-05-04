import type { PayloadHandler } from 'payload/config'
import mercadopago from 'mercadopago'

import type { CartItems } from '../payload-types'

const getMPConfig = () => {
  const isLive = process.env.NEXT_PUBLIC_IS_LIVE === 'true'
  return {
    accessToken: isLive
      ? process.env.MP_ACCESS_TOKEN_PROD
      : process.env.MP_ACCESS_TOKEN_TEST,
  }
}

export const createMercadoPagoPreference: PayloadHandler = async (req, res): Promise<void> => {
  const { user, payload } = req

  if (!user) {
    res.status(401).send('Unauthorized')
    return
  }

  const fullUser = await payload.findByID({
    collection: 'users',
    id: user?.id,
  })

  if (!fullUser) {
    res.status(404).json({ error: 'User not found' })
    return
  }

  try {
    const { accessToken } = getMPConfig()

    if (!accessToken) {
      throw new Error('Mercado Pago access token not configured')
    }

    mercadopago.configure({
      access_token: accessToken,
    })

    const hasItems = fullUser?.cart?.items?.length > 0

    if (!hasItems) {
      throw new Error('No items in cart')
    }

    // Build items for Mercado Pago
    const items = await Promise.all(
      fullUser?.cart?.items?.map(async (item: CartItems[0]): Promise<mercadopago.PaymentItem> => {
        const { product, quantity } = item

        if (!quantity || typeof product === 'string') {
          return null
        }

        const price = typeof product.price === 'number' ? product.price : 0

        return {
          id: product.id?.toString() || product.slug,
          title: product.title,
          quantity,
          unit_price: price,
          currency_id: 'USD',
          description: product.meta?.description || product.title,
        }
      }),
    )

    const validItems = items.filter(Boolean) as mercadopago.PaymentItem[]

    if (validItems.length === 0) {
      throw new Error('No valid items in cart')
    }

    // Calculate total
    const total = validItems.reduce((sum, item) => sum + item.unit_price * item.quantity, 0)

    // Create preference
    const preference = {
      items: validItems,
      payer: {
        name: fullUser.name?.split(' ')[0] || '',
        surname: fullUser.name?.split(' ').slice(1).join(' ') || '',
        email: fullUser.email,
      },
      payment_methods: {
        excluded_payment_types: [
          { id: 'atm' },
        ],
        installments: 1,
      },
      external_reference: user?.id?.toString(),
      back_urls: {
        success: `${process.env.NEXT_PUBLIC_SERVER_URL}/order-confirmation`,
        failure: `${process.env.NEXT_PUBLIC_SERVER_URL}/checkout?error=payment_failed`,
        pending: `${process.env.NEXT_PUBLIC_SERVER_URL}/order-confirmation?status=pending`,
      },
      auto_return: 'approved',
      statement_descriptor: 'TECHNO RETRO STORE',
      binary_mode: false,
    }

    const result = await mercadopago.preferences.create(preference)

    res.send({
      preference_id: result.body.id,
      init_point: result.body.init_point,
      sandbox_init_point: result.body.sandbox_init_point,
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    payload.logger.error(`Mercado Pago Error: ${message}`)
    res.json({ error: message })
  }
}