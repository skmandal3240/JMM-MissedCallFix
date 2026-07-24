import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = createServerSupabaseClient()
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: business } = await supabase
      .from('businesses')
      .select('id')
      .eq('clerk_user_id', user.id)
      .single()

    if (!business) {
      return NextResponse.json({ error: 'Business not found' }, { status: 404 })
    }

    // Verify conversation belongs to business
    const { data: conversation } = await supabase
      .from('conversations')
      .select('id')
      .eq('id', id)
      .eq('business_id', business.id)
      .single()

    if (!conversation) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 })
    }

    // Get messages
    const { data: messages, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', id)
      .order('created_at', { ascending: true })

    if (error) throw error

    return NextResponse.json({ messages: messages || [] })
  } catch (error) {
    console.error('Get messages error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = createServerSupabaseClient()
    
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: business } = await supabase
      .from('businesses')
      .select('id, twilio_phone_number')
      .eq('clerk_user_id', user.id)
      .single()

    if (!business) {
      return NextResponse.json({ error: 'Business not found' }, { status: 404 })
    }

    // Verify conversation
    const { data: conversation } = await supabase
      .from('conversations')
      .select('id, customer_phone, state')
      .eq('id', id)
      .eq('business_id', business.id)
      .single()

    if (!conversation) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 })
    }

    const body = await request.json()
    const { body: messageBody } = body

    if (!messageBody || !messageBody.trim()) {
      return NextResponse.json({ error: 'Message body required' }, { status: 400 })
    }

    // Send via Twilio (server-side)
    const twilio = require('twilio')(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    )

    const message = await twilio.messages.create({
      body: messageBody.trim(),
      from: business.twilio_phone_number,
      to: conversation.customer_phone
    })

    // Log outbound message
    await supabase.from('messages').insert({
      conversation_id: id,
      direction: 'outbound',
      body: messageBody.trim(),
      twilio_sid: message.sid,
      status: 'sent',
      ai_generated: false
    })

    // Update conversation
    await supabase
      .from('conversations')
      .update({
        last_outbound_at: new Date().toISOString(),
        message_count: supabase.rpc('increment_message_count', { convo_id: id })
      })
      .eq('id', id)

    return NextResponse.json({ message, success: true })
  } catch (error) {
    console.error('Send message error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}