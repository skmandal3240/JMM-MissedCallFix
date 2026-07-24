import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { generateSMSResponse, extractIntent } from '@/lib/ai'
import twilio from 'twilio'

const twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID!, process.env.TWILIO_AUTH_TOKEN!)

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const callSid = formData.get('CallSid') as string
    const from = formData.get('From') as string // Customer's phone
    const to = formData.get('To') as string // Our Twilio number
    const callStatus = formData.get('CallStatus') as string // 'no-answer', 'busy', 'failed'

    console.log('Missed call webhook:', { callSid, from, to, callStatus })

    // Only process missed/unanswered calls
    if (!['no-answer', 'busy', 'failed'].includes(callStatus)) {
      return NextResponse.json({ status: 'ignored', reason: `Call status: ${callStatus}` })
    }

    // Find business by Twilio number
    const { data: business, error: bizError } = await supabaseAdmin
      .from('businesses')
      .select('*')
      .eq('twilio_phone_number', to)
      .single()

    if (bizError || !business) {
      console.error('Business not found for Twilio number:', to)
      return NextResponse.json({ status: 'error', message: 'Business not configured' }, { status: 404 })
    }

    // Check if business is active and has subscription
    if (!business.is_active || business.subscription_status !== 'active') {
      return NextResponse.json({ status: 'error', message: 'Business subscription inactive' })
    }

    // Check if we recently created a conversation for this customer (avoid spam)
    const { data: recentConvo } = await supabaseAdmin
      .from('conversations')
      .select('id, created_at')
      .eq('business_id', business.id)
      .eq('customer_phone', from)
      .gte('created_at', new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString()) // 24 hours
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (recentConvo) {
      console.log('Recent conversation exists, skipping duplicate:', recentConvo.id)
      return NextResponse.json({ status: 'skipped', reason: 'Recent conversation exists' })
    }

    // Create new conversation
    const { data: conversation, error: convoError } = await supabaseAdmin
      .from('conversations')
      .insert({
        business_id: business.id,
        customer_phone: from,
        status: 'new',
        metadata: { initial_call_sid: callSid, call_status: callStatus }
      })
      .select()
      .single()

    if (convoError) throw convoError

    // Generate initial SMS response
    const aiResponse = await generateSMSResponse({
      businessName: business.name,
      businessType: business.business_type,
      serviceArea: business.service_area,
      services: business.services,
      calendarLink: business.calendar_link,
      customerPhone: from,
      conversationHistory: [],
      currentState: {}
    })

    // Send SMS via Twilio
    const message = await twilioClient.messages.create({
      body: aiResponse,
      from: to,
      to: from
    })

    // Log outbound message
    await supabaseAdmin.from('messages').insert({
      conversation_id: conversation.id,
      direction: 'outbound',
      body: aiResponse,
      twilio_sid: message.sid,
      status: 'sent',
      ai_generated: true
    })

    // Update conversation
    await supabaseAdmin
      .from('conversations')
      .update({
        status: 'active',
        last_outbound_at: new Date().toISOString(),
        message_count: 1
      })
      .eq('id', conversation.id)

    // Track usage
    await supabaseAdmin.from('usage_events').insert({
      business_id: business.id,
      event_type: 'sms_sent',
      quantity: 1,
      metadata: { conversation_id: conversation.id, trigger: 'missed_call' }
    })

    console.log('Missed call handled:', { conversationId: conversation.id, messageSid: message.sid })

    return NextResponse.json({ 
      status: 'success', 
      conversationId: conversation.id,
      messageSid: message.sid 
    })

  } catch (error) {
    console.error('Missed call webhook error:', error)
    return NextResponse.json({ status: 'error', message: 'Internal server error' }, { status: 500 })
  }
}