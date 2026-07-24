import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { generateSMSResponse, extractIntent, shouldBookAppointment } from '@/lib/ai'
import twilio from 'twilio'

const twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID!, process.env.TWILIO_AUTH_TOKEN!)

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const messageSid = formData.get('MessageSid') as string
    const from = formData.get('From') as string // Customer's phone
    const to = formData.get('To') as string // Our Twilio number
    const body = formData.get('Body') as string // Customer's message

    console.log('Inbound SMS:', { messageSid, from, to, body })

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

    // Find active conversation
    const { data: conversation, error: convoError } = await supabaseAdmin
      .from('conversations')
      .select('*')
      .eq('business_id', business.id)
      .eq('customer_phone', from)
      .in('status', ['new', 'active'])
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (convoError || !conversation) {
      console.log('No active conversation found, creating new one')
      // Create new conversation for inbound-first messages
      const { data: newConvo } = await supabaseAdmin
        .from('conversations')
        .insert({
          business_id: business.id,
          customer_phone: from,
          status: 'active',
          metadata: { inbound_first: true }
        })
        .select()
        .single()
      
      if (!newConvo) throw new Error('Failed to create conversation')
      return handleInboundMessage(newConvo, business, body, messageSid)
    }

    return handleInboundMessage(conversation, business, body, messageSid)

  } catch (error) {
    console.error('Inbound SMS webhook error:', error)
    return NextResponse.json({ status: 'error', message: 'Internal server error' }, { status: 500 })
  }
}

async function handleInboundMessage(
  conversation: any,
  business: any,
  customerMessage: string,
  messageSid: string
) {
  // Log inbound message
  await supabaseAdmin.from('messages').insert({
    conversation_id: conversation.id,
    direction: 'inbound',
    body: customerMessage,
    twilio_sid: messageSid,
    status: 'received'
  })

  // Update conversation
  await supabaseAdmin
    .from('conversations')
    .update({
      last_inbound_at: new Date().toISOString(),
      message_count: conversation.message_count + 1
    })
    .eq('id', conversation.id)

  // Track usage
  await supabaseAdmin.from('usage_events').insert({
    business_id: business.id,
    event_type: 'sms_received',
    quantity: 1,
    metadata: { conversation_id: conversation.id }
  })

  // Extract intent
  const intent = await extractIntent(customerMessage, {
    businessName: business.name,
    businessType: business.business_type,
    serviceArea: business.service_area,
    services: business.services,
    calendarLink: business.calendar_link,
    customerPhone: conversation.customer_phone,
    conversationHistory: [], // We'll fetch recent messages if needed
    currentState: conversation.state
  })

  // Update conversation state
  const newState = { ...conversation.state, ...intent.entities, last_intent: intent.intent }
  await supabaseAdmin
    .from('conversations')
    .update({ state: newState })
    .eq('id', conversation.id)

  // Handle special intents
  if (intent.intent === 'not_interested' || intent.intent === 'spam') {
    await supabaseAdmin
      .from('conversations')
      .update({ status: intent.intent === 'spam' ? 'spam' : 'closed' })
      .eq('id', conversation.id)
    
    const politeEnding = intent.intent === 'spam' 
      ? '' 
      : 'No problem! Have a great day.'
    
    await sendSMS(business, conversation.customer_phone, politeEnding, conversation.id)
    return NextResponse.json({ status: 'closed', intent: intent.intent })
  }

  // Check if we should send calendar link
  const shouldBook = await shouldBookAppointment({
    businessName: business.name,
    businessType: business.business_type,
    serviceArea: business.service_area,
    services: business.services,
    calendarLink: business.calendar_link,
    customerPhone: conversation.customer_phone,
    conversationHistory: await getRecentMessages(conversation.id),
    currentState: newState
  })

  // Generate AI response
  const aiResponse = await generateSMSResponse({
    businessName: business.name,
    businessType: business.business_type,
    serviceArea: business.service_area,
    services: business.services,
    calendarLink: shouldBook ? business.calendar_link : '',
    customerPhone: conversation.customer_phone,
    conversationHistory: await getRecentMessages(conversation.id),
    currentState: newState
  })

  // Send response
  await sendSMS(business, conversation.customer_phone, aiResponse, conversation.id)

  // If booking intent detected, update conversation
  if (intent.intent === 'booking' || intent.intent === 'urgent') {
    await supabaseAdmin
      .from('conversations')
      .update({ status: 'booking' })
      .eq('id', conversation.id)
  }

  return NextResponse.json({ status: 'success', intent: intent.intent })
}

async function getRecentMessages(conversationId: string) {
  const { data } = await supabaseAdmin
    .from('messages')
    .select('direction, body')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })
    .limit(10)
  
  return (data || []).map(m => ({
    role: m.direction === 'inbound' ? 'user' : 'assistant',
    content: m.body
  }))
}

async function sendSMS(business: any, to: string, body: string, conversationId: string) {
  if (!body.trim()) return
  
  const message = await twilioClient.messages.create({
    body,
    from: business.twilio_phone_number,
    to
  })

  await supabaseAdmin.from('messages').insert({
    conversation_id: conversationId,
    direction: 'outbound',
    body,
    twilio_sid: message.sid,
    status: 'sent',
    ai_generated: true
  })

  await supabaseAdmin
    .from('conversations')
    .update({
      last_outbound_at: new Date().toISOString(),
      message_count: supabaseAdmin.rpc('increment', { row_id: conversationId, column: 'message_count' })
    })
    .eq('id', conversationId)

  await supabaseAdmin.from('usage_events').insert({
    business_id: business.id,
    event_type: 'sms_sent',
    quantity: 1,
    metadata: { conversation_id: conversationId }
  })

  console.log('SMS sent:', { to, messageSid: message.sid })
  return message
}