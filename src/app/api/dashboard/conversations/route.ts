import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'

export async function GET(request: NextRequest) {
  try {
    const supabase = createServerSupabaseClient()
    
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get user's business
    const { data: business, error: bizError } = await supabase
      .from('businesses')
      .select('id')
      .eq('clerk_user_id', user.id)
      .single()

    if (bizError || !business) {
      return NextResponse.json({ conversations: [] })
    }

    // Parse query params
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    // Build query
    let query = supabase
      .from('conversations')
      .select('*', { count: 'exact' })
      .eq('business_id', business.id)
      .order('last_inbound_at', { ascending: false, nullsFirst: false })
      .range(offset, offset + limit - 1)

    if (status && status !== 'all') {
      query = query.eq('status', status)
    }

    const { data: conversations, error, count } = await query

    if (error) throw error

    return NextResponse.json({ 
      conversations: conversations || [],
      total: count || 0,
      limit,
      offset
    })

  } catch (error) {
    console.error('Conversations API error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}