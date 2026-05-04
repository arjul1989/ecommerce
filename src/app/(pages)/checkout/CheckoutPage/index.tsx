'use client'

import React, { Fragment, useEffect, useState } from 'react'
import { Elements } from '@stripe/react-stripe-js'
import { loadStripe } from '@stripe/stripe-js'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { Settings } from '../../../../payload/payload-types'
import { Button } from '../../../_components/Button'
import { LoadingShimmer } from '../../../_components/LoadingShimmer'
import { useAuth } from '../../../_providers/Auth'
import { useCart } from '../../../_providers/Cart'
import { useTheme } from '../../../_providers/Theme'
import cssVariables from '../../../cssVariables'
import { CheckoutForm } from '../CheckoutForm'
import { CheckoutItem } from '../CheckoutItem'
import { PaymentMethodSelector, PaymentMethod } from '../PaymentMethodSelector'

import classes from './index.module.scss'

const apiKey = `${process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY}`
const stripe = loadStripe(apiKey)

export const CheckoutPage: React.FC<{
  settings: Settings
}> = props => {
  const {
    settings: { productsPage },
  } = props

  const { user } = useAuth()
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [mpPreference, setMpPreference] = useState<{ init_point: string } | null>(null)
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod>('stripe')
  const hasMadePaymentIntent = React.useRef(false)
  const { theme } = useTheme()

  const { cart, cartIsEmpty, cartTotal } = useCart()

  useEffect(() => {
    if (user !== null && cartIsEmpty) {
      router.push('/cart')
    }
  }, [router, user, cartIsEmpty])

  useEffect(() => {
    if (user && cart && hasMadePaymentIntent.current === false) {
      hasMadePaymentIntent.current = true

      if (selectedPaymentMethod === 'stripe') {
        const makeStripeIntent = async () => {
          try {
            const paymentReq = await fetch(
              `${process.env.NEXT_PUBLIC_SERVER_URL}/api/create-payment-intent`,
              {
                method: 'POST',
                credentials: 'include',
              },
            )

            const res = await paymentReq.json()

            if (res.error) {
              setError(res.error)
            } else if (res.client_secret) {
              setError(null)
              setClientSecret(res.client_secret)
              setMpPreference(null)
            }
          } catch (e) {
            setError('Something went wrong.')
          }
        }

        makeStripeIntent()
      } else {
        const makeMPPreference = async () => {
          try {
            const preferenceReq = await fetch(
              `${process.env.NEXT_PUBLIC_SERVER_URL}/api/create-mercado-pago-preference`,
              {
                method: 'POST',
                credentials: 'include',
              },
            )

            const res = await preferenceReq.json()

            if (res.error) {
              setError(res.error)
            } else if (res.init_point) {
              setError(null)
              setMpPreference({ init_point: res.init_point })
              setClientSecret(null)
            }
          } catch (e) {
            setError('Something went wrong with Mercado Pago.')
          }
        }

        makeMPPreference()
      }
    }
  }, [cart, user, selectedPaymentMethod])

  const handlePaymentMethodChange = (method: PaymentMethod) => {
    if (method !== selectedPaymentMethod) {
      hasMadePaymentIntent.current = false
      setSelectedPaymentMethod(method)
      setClientSecret(null)
      setMpPreference(null)
      setError(null)
    }
  }

  const handleMercadoPagoCheckout = async () => {
    if (!mpPreference?.init_point) return

    // Redirect to Mercado Pago checkout
    window.location.href = mpPreference.init_point
  }

  if (!user) return null

  return (
    <Fragment>
      {cartIsEmpty && (
        <div>
          {'Your '}
          <Link href="/cart">cart</Link>
          {' is empty.'}
          {typeof productsPage === 'object' && productsPage?.slug && (
            <Fragment>
              {' '}
              <Link href={`/${productsPage.slug}`}>Continue shopping?</Link>
            </Fragment>
          )}
        </div>
      )}
      {!cartIsEmpty && (
        <div className={classes.items}>
          <div className={classes.header}>
            <p>Products</p>
            <div className={classes.headerItemDetails}>
              <p></p>
              <p className={classes.quantity}>Quantity</p>
            </div>
            <p className={classes.subtotal}>Subtotal</p>
          </div>

          <ul>
            {cart?.items?.map((item, index) => {
              if (typeof item.product === 'object') {
                const {
                  quantity,
                  product,
                  product: { title, meta },
                } = item

                if (!quantity) return null

                const metaImage = meta?.image

                return (
                  <Fragment key={index}>
                    <CheckoutItem
                      product={product}
                      title={title}
                      metaImage={metaImage}
                      quantity={quantity}
                      index={index}
                    />
                  </Fragment>
                )
              }
              return null
            })}
            <div className={classes.orderTotal}>
              <p>Order Total</p>
              <p>{cartTotal.formatted}</p>
            </div>
          </ul>
        </div>
      )}

      {/* Payment Method Selector */}
      {!cartIsEmpty && (
        <PaymentMethodSelector
          selectedMethod={selectedPaymentMethod}
          onSelectMethod={handlePaymentMethodChange}
        />
      )}

      {/* Stripe Checkout */}
      {!clientSecret && !mpPreference && !error && !cartIsEmpty && (
        <div className={classes.loading}>
          <LoadingShimmer number={2} />
        </div>
      )}

      {!mpPreference && error && selectedPaymentMethod === 'stripe' && (
        <div className={classes.error}>
          <p>{`Error: ${error}`}</p>
          <Button label="Back to cart" href="/cart" appearance="secondary" />
        </div>
      )}

      {!mpPreference && error && selectedPaymentMethod === 'mercadopago' && (
        <div className={classes.error}>
          <p>{`Error: ${error}`}</p>
          <Button label="Back to cart" href="/cart" appearance="secondary" />
        </div>
      )}

      {clientSecret && selectedPaymentMethod === 'stripe' && stripe && (
        <Fragment>
          <h3 className={classes.payment}>Payment Details</h3>
          {error && <p>{`Error: ${error}`}</p>}
          <Elements
            stripe={stripe}
            options={{
              clientSecret,
              appearance: {
                theme: 'stripe',
                variables: {
                  colorText:
                    theme === 'dark' ? cssVariables.colors.base0 : cssVariables.colors.base1000,
                  fontSizeBase: '16px',
                  fontWeightNormal: '500',
                  fontWeightBold: '600',
                  colorBackground:
                    theme === 'dark' ? cssVariables.colors.base850 : cssVariables.colors.base0,
                  fontFamily: 'Inter, sans-serif',
                  colorTextPlaceholder: cssVariables.colors.base500,
                  colorIcon:
                    theme === 'dark' ? cssVariables.colors.base0 : cssVariables.colors.base1000,
                  borderRadius: '0px',
                  colorDanger: cssVariables.colors.error500,
                  colorDangerText: cssVariables.colors.error500,
                },
              },
            }}
          >
            <CheckoutForm />
          </Elements>
        </Fragment>
      )}

      {/* Mercado Pago Checkout */}
      {mpPreference && selectedPaymentMethod === 'mercadopago' && (
        <div className={classes.mpCheckout}>
          <h3 className={classes.payment}>Mercado Pago</h3>
          <p className={classes.mpInstructions}>
            Click the button below to proceed with your Mercado Pago payment.
          </p>
          <div className={classes.mpActions}>
            <Button label="Back to cart" href="/cart" appearance="secondary" />
            <Button
              label="Pay with Mercado Pago"
              onClick={handleMercadoPagoCheckout}
              appearance="primary"
            />
          </div>
        </div>
      )}
    </Fragment>
  )
}