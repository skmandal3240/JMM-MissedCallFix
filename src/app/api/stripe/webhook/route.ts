import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import Stripe from 'stripe'
import { createServerAdminClient } from '@/lib/supabase-server'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-04-10'
})

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!

export async function POST(request: NextRequest) {
  try {
    const body = await request.text()
    const headersList = await headers()
    const signature = headersList.get('stripe-signature')

    if (!signature) {
      return NextResponse.json({ error: 'Missing signature' }, { status: 400 })
    }

    let event: Stripe.Event

    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
    } catch (err) {
      console.error('Webhook signature verification failed:', err)
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
    }

    const admin = createServerAdminClient()

    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription
        const customerId = subscription.customer as string
        
        // Find business by stripe customer ID
        const { data: business } = await admin
          .from('businesses')
          .select('id')
          .eq('stripe_customer_id', customerId)
          .single()

        if (business) {
          await admin
            .from('businesses')
            .update({
              stripe_subscription_id: subscription.id,
              stripe_price_id: subscription.items.data[0]?.price.id,
              stripe_current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
              updated_at: new Date().toISOString()
            })
            .eq('id', business.id)

          // Also update subscriptions table
          await admin
            .from('subscriptions')
            .upsert({
              business_id: business.id,
              stripe_subscription_id: subscription.id,
              stripe_customer_id: customerId,
              stripe_price_id: subscription.items.data[0]?.price.id,
              status: subscription.status,
              current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
              current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
              cancel_at_period_end: subscription.cancel_at_period_end,
              trial_start: subscription.trial_start ? new Date(subscription.trial_start * 1000).toISOString() : null,
              trial_end: subscription.trial_end ? new Date(subscription.trial_end * 1000).toISOString() : null
            })
        }
        break
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription
        const customerId = subscription.customer as string

        const { data: business } = await admin
          .from('businesses')
          .select('id')
          .eq('stripe_customer_id', customerId)
          .single()

        if (business) {
          await admin
            .from('businesses')
            .update({
              stripe_subscription_id: null,
              stripe_price_id: null,
              updated_at: new Date().toISOString()
            })
            .eq('id', business.id)

          await admin
            .from('subscriptions')
            .update({ status: 'canceled' })
            .eq('stripe_subscription_id', subscription.id)
        }
        break
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice
        const customerId = invoice.customer as string

        const { data: business } = await admin
          .from('businesses')
          .select('id')
          .eq('stripe_customer_id', customerId)
          .single()

        if (business) {
          // Could send notification email here
          console.log('Payment failed for business:', business.id)
        }
        break
      }

      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session
        // Handle one-time payments if needed
        break
      }
    }

    // Log webhook
    await admin.from('webhook_logs').insert({
      source: 'stripe',
      event_type: event.type,
      payload: event.data.object,
      processed: true
    })

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Stripe webhook error:', error)
    
    const admin = createServerAdminClient()
    await admin.from('webhook_logs').insert({
      source: 'stripe',
      event_type: 'error',
      payload: {},
      processed: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    })

    return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 })
  }
}