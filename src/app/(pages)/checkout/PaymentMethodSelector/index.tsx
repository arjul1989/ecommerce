'use client'

import React from 'react'

import classes from './index.module.scss'

export type PaymentMethod = 'stripe' | 'mercadopago'

interface PaymentMethodSelectorProps {
  selectedMethod: PaymentMethod
  onSelectMethod: (method: PaymentMethod) => void
}

export const PaymentMethodSelector: React.FC<PaymentMethodSelectorProps> = ({
  selectedMethod,
  onSelectMethod,
}) => {
  return (
    <div className={classes.selector}>
      <h4 className={classes.title}>Select Payment Method</h4>

      <div className={classes.options}>
        <button
          type="button"
          className={`${classes.option} ${selectedMethod === 'stripe' ? classes.selected : ''}`}
          onClick={() => onSelectMethod('stripe')}
        >
          <div className={classes.radio}>
            {selectedMethod === 'stripe' && <div className={classes.radioInner} />}
          </div>
          <div className={classes.optionContent}>
            <span className={classes.optionTitle}>Credit/Debit Card</span>
            <span className={classes.optionDesc}>Pay securely with Stripe</span>
          </div>
          <div className={classes.cardIcons}>
            <span className={classes.cardIcon}>VISA</span>
            <span className={classes.cardIcon}>MC</span>
            <span className={classes.cardIcon}>AMEX</span>
          </div>
        </button>

        <button
          type="button"
          className={`${classes.option} ${selectedMethod === 'mercadopago' ? classes.selected : ''}`}
          onClick={() => onSelectMethod('mercadopago')}
        >
          <div className={classes.radio}>
            {selectedMethod === 'mercadopago' && <div className={classes.radioInner} />}
          </div>
          <div className={classes.optionContent}>
            <span className={classes.optionTitle}>Mercado Pago</span>
            <span className={classes.optionDesc}>Pay with your Mercado Pago account</span>
          </div>
          <div className={classes.mpLogo}>MP</div>
        </button>
      </div>
    </div>
  )
}