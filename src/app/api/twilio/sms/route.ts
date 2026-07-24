import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { generateSMSResponse, extractIntent } from '@/lib/ai'
import twilio from 'twilio'

const twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID!, process.env.TWILIO_AUTH_TOKEN!)

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    
    // Twilio SMS webhook fields
    const messageSid = formData.get('MessageSid') as string
    const from = formData.get('From') as string // Customer's phone
    const to = formData.get('To') as string    // Our Twilio number
    const body = formData.get('Body') as string
    const numMedia = parseInt(formData.get('NumMedia') as string || '0')

    console.log('Inbound SMS:', { messageSid, from, to, body, numMedia })

    // Find business by Twilio number
    const { data: business, error: bizError } = await supabaseAdmin
      .from('businesses')
      .select('*')
      .eq('twilio_phone_number', to)
      .single()

    if (bizError || !business) {
      console.error('Business not found for:', to)
      return NextResponse.json({ status: 'error', message: 'Not configured' }, { status: 404 })
    }

    if (!business.is_active) {
      return NextResponse.json({ status: 'error', message: 'Business inactive' })
    }

    // Find or create conversation
    let { data: conversation } = await supabaseAdmin
      .from('conversations')
      .select('*')
      .eq('business_id', business.id)
      .eq('customer_phone', from)
      .in('status', ['new', 'active', 'qualifying', 'booking'])
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    const isNewConversation = !conversation

    if (isNewConversation) {
      const { data: newConvo, error: convoError } = await supabaseAdmin
        .from('conversations')
        .insert({
          business_id: business.id,
          customer_phone: from,
          status: 'active',
          metadata: { source: 'inbound_sms', first_message_sid: messageSid }
        })
        .select()
        .single()

      if (convoError) throw convoError
      conversation = newConvo
    }

    // Log inbound message
    await supabaseAdmin.from('messages').insert({
      conversation_id: conversation.id,
      direction: 'inbound',
      body,
      twilio_sid: messageSid,
      status: 'received',
      ai_generated: false
    })

    // Track usage
    await supabaseAdmin.from('usage_events').insert({
      business_id: business.id,
      event_type: 'sms_received',
      metadata: { conversation_id: conversation.id }
    })

    // Check for STOP/opt-out
    const lowerBody = body.toLowerCase().trim()
    if (['stop', 'unsubscribe', 'cancel', 'remove'].includes(lowerBody)) {
      await supabaseAdmin
        .from('conversations')
        .update({ status: 'closed', closed_reason: 'customer_opt_out' })
        .eq('id', conversation.id)
      
      await twilioClient.messages.create({
        body: "You've been unsubscribed. No more messages will be sent. Reply START to resubscribe.",
        from: to,
        to: from
      })
      
      return NextResponse.json({ status: 'opted_out' })
    }

    // Extract intent
    const intent = await extractIntent(body, {
      businessName: business.name,
      businessType: business.business_type,
      serviceArea: business.service_area,
      services: business.services.map((s: any) => s.name),
      calendarLink: business.cal_com_link,
      customerPhone: from,
      conversationHistory: [], // We'll fetch recent messages below
      currentState: conversation.state || {}
    })

    // Fetch recent conversation history for context
    const { data: recentMessages } = await supabaseAdmin
      .from('messages')
      .select('direction, body')
      .eq('conversation_id', conversation.id)
      .order('created_at', { ascending: true })
      .limit(10)

    const conversationHistory = recentMessages?.map(m => ({
      role: m.direction === 'inbound' ? 'user' : 'assistant',
      content: m.body
    })) || []

    // Generate AI response
    const aiResponse = await generateSMSResponse({
      businessName: business.name,
      businessType: business.business_type,
      serviceArea: business.service_area,
      services: business.services.map((s: any) => s.name),
      calendarLink: business.cal_com_link,
      customerPhone: from,
      conversationHistory,
      currentState: conversation.state || {}
    })

    // Send SMS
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

    // Track usage
    await supabaseAdmin.from('usage_events').insert({
      business_id: business.id,
      event_type: 'sms_sent',
      metadata: { conversation_id: conversation.id }
    })

    // Update conversation
    const newState = { ...(conversation.state || {}), ...intent.entities }
    const newStatus = intent.intent === 'booking' ? 'booking' : 
                      intent.intent === 'not_interested' ? 'closed' :
                      'active'

    await supabaseAdmin
      .from('conversations')
      .update({
        status: newStatus,
        state: newState,
        last_inbound_at: new Date().toISOString(),
        last_outbound_at: new Date().toISOString(),
        message_count: conversation.message_count + 2,
        closed_reason: intent.intent === 'not_interested' ? 'not_interested' : null
      })
      .eq('id', conversation.id)

    // If booking intent, try to create Cal.com booking
    if (intent.intent === 'booking' && business.cal_com_api_key) {
      // This would integrate with Cal.com API
      // For now, we just include the link in the AI response
    }

    return NextResponse.json({ 
      status: 'ok', 
      conversation_id: conversation.id,
      intent: intent.intent 
    })

  } catch (error) {
    console.error('SMS webhook error:', error)
    
    // Log webhook error
    await supabaseAdmin.from('webhook_logs').insert({
      source: 'twilio_sms',
      event_type: 'inbound_sms',
      payload: Object.fromEntries(await request.formData()),
      error: error instanceof Error ? error.message : 'Unknown error'
    })

    return NextResponse.json({ status: 'error' }, { status: 500 })
  }
}