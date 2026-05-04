import { NextRequest, NextResponse } from 'next/server'
import mercadopago from 'mercadopago'
import { getMPConfig } from '../../../payload/endpoints/create-mercado-pago-preference'

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const { accessToken } = getMPConfig()

    if (!accessToken) {
      return NextResponse.json({ error: 'MP not configured' }, { status: 500 })
    }

    mercadopago.configure({
      access_token: accessToken,
    })

    const body = await req.text()
    const topic = req.headers.get('x-topic') || req.headers.get('x-hook-topic')

    if (!topic) {
      return NextResponse.json({ error: 'Missing topic header' }, { status: 400 })
    }

    // Handle payment notification
    if (topic === 'payment') {
      const paymentId = body // payment ID comes in the body for payment topic

      if (!paymentId) {
        return NextResponse.json({ error: 'Missing payment ID' }, { status: 400 })
      }

      const payment = await mercadopago.payment.findById(Number(paymentId))

      if (!payment || !payment.body) {
        return NextResponse.json({ error: 'Payment not found' }, { status: 404 })
      }

      const { status, external_reference, id } = payment.body

      // Log the payment status for debugging
      console.log(`Mercado Pago Payment ${id}: ${status}, Ref: ${external_reference}`)

      // Here you would typically:
      // 1. Find the order by external_reference (user ID)
      // 2. Update the order status based on payment status
      // 3. Handle different payment statuses (approved, pending, rejected, etc.)

      if (status === 'approved') {
        // Payment approved - order processing continues
        // The order creation happens in the frontend after redirect
      }
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('MP Webhook Error:', error)
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 })
  }
}

// Required for Mercado Pago to verify the webhook exists
export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ status: 'MP Webhook active' })
}