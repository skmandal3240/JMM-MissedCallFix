import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { createServerAdminClient } from '@/lib/supabase-server'
import Stripe from 'stripe'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-04-10'
})

export async function POST(request: NextRequest) {
  try {
    const supabase = createServerSupabaseClient()
    const admin = createServerAdminClient()

    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      name,
      business_type,
      service_area,
      phone_number,
      services,
      hours,
      timezone,
      cal_com_link,
      custom_first_message,
      brand_voice_examples
    } = body

    // Validate required fields
    if (!name || !business_type || !service_area || !phone_number) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    if (!cal_com_link) {
      return NextResponse.json({ error: 'Cal.com link is required' }, { status: 400 })
    }

    // Check if business already exists for this user
    const { data: existingBusiness } = await admin
      .from('businesses')
      .select('id')
      .eq('clerk_user_id', user.id)
      .single()

    // Format services
    const formattedServices = services
      .filter((s: any) => s.name && s.name.trim())
      .map((s: any) => ({
        name: s.name.trim(),
        duration: parseInt(s.duration) || 60,
        price: parseFloat(s.price) || 0
      }))

    // Create Stripe customer
    const customer = await stripe.customers.create({
      email: user.email || undefined,
      name,
      metadata: { clerk_user_id: user.id }
    })

    // Create Stripe subscription (trial)
    const priceId = process.env.STRIPE_PRICE_ID_MONTHLY!
    const subscription = await stripe.subscriptions.create({
      customer: customer.id,
      items: [{ price: priceId }],
      trial_period_days: 7,
      payment_behavior: 'default_incomplete',
      expand: ['latest_invoice.payment_intent']
    })

    const businessData = {
      clerk_user_id: user.id,
      name,
      business_type,
      service_area,
      twilio_phone_number: phone_number,
      cal_com_link,
      services: formattedServices,
      hours,
      timezone: timezone || 'America/Chicago',
      custom_first_message,
      brand_voice_examples: brand_voice_examples || [],
      stripe_customer_id: customer.id,
      stripe_subscription_id: subscription.id,
      stripe_price_id: priceId,
      stripe_current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
      trial_ends_at: new Date(subscription.trial_end * 1000).toISOString(),
      settings: {
        ai_responses_enabled: true,
        calendar_booking_enabled: true,
        usage_tracking_enabled: true
      }
    }

    let business
    if (existingBusiness) {
      const { data, error } = await admin
        .from('businesses')
        .update(businessData)
        .eq('id', existingBusiness.id)
        .select()
        .single()

      if (error) throw error
      business = data
    } else {
      const { data, error } = await admin
        .from('businesses')
        .insert(businessData)
        .select()
        .single()

      if (error) throw error
      business = data
    }

    return NextResponse.json({ 
      business,
      subscription_status: subscription.status,
      client_secret: subscription.latest_invoice?.payment_intent?.client_secret
    })

  } catch (error) {
    console.error('Onboarding error:', error)
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : 'Internal server error' 
    }, { status: 500 })
  }
}