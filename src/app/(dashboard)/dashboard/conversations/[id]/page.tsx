'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Send, Phone, Calendar, CheckCircle, AlertCircle, XCircle, Loader2, MoreVertical, Edit2, Trash2, Copy, Check, X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Message {
  id: string
  direction: 'inbound' | 'outbound'
  body: string
  status: string
  ai_generated: boolean
  created_at: string
}

interface Conversation {
  id: string
  customer_phone: string
  customer_name: string | null
  status: string
  message_count: number
  last_inbound_at: string | null
  last_outbound_at: string | null
  booked_at: string | null
  booking_details: any
  created_at: string
  state: Record<string, any>
}

export default function ConversationDetail() {
  const params = useParams()
  const router = useRouter()
  const conversationId = params.id as string
  
  const [conversation, setConversation] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [newMessage, setNewMessage] = useState('')
  const [showManualOverride, setShowManualOverride] = useState(false)

  const fetchData = async () => {
    try {
      const [convoRes, msgRes] = await Promise.all([
        fetch(`/api/dashboard/conversations/${conversationId}`),
        fetch(`/api/dashboard/conversations/${conversationId}/messages`)
      ])
      
      if (convoRes.ok) {
        const data = await convoRes.json()
        setConversation(data.conversation)
      }
      
      if (msgRes.ok) {
        const data = await msgRes.json()
        setMessages(data.messages || [])
      }
    } catch (error) {
      console.error('Failed to fetch conversation:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [conversationId])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessage.trim() || sending) return
    
    setSending(true)
    try {
      const res = await fetch(`/api/dashboard/conversations/${conversationId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: newMessage })
      })
      
      if (res.ok) {
        setNewMessage('')
        fetchData()
      }
    } catch (error) {
      console.error('Failed to send message:', error)
    } finally {
      setSending(false)
    }
  }

  const handleStatusChange = async (newStatus: string) => {
    if (!conversation) return
    
    try {
      const res = await fetch(`/api/dashboard/conversations/${conversationId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      })
      
      if (res.ok) {
        fetchData()
      }
    } catch (error) {
      console.error('Failed to update status:', error)
    }
  }

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const formatPhone = (phone: string) => {
    if (!phone) return ''
    const cleaned = phone.replace(/\D/g, '')
    if (cleaned.length === 11 && cleaned[0] === '1') {
      return `+1 (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`
    }
    if (cleaned.length === 10) {
      return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`
    }
    return phone
  }

  const getStatusConfig = (status: string) => {
    const configs: Record<string, { label: string; class: string; icon: React.ReactNode }> = {
      new: { label: 'New', class: 'bg-blue-100 text-blue-800', icon: <Phone className="w-3 h-3" /> },
      active: { label: 'Active', class: 'bg-green-100 text-green-800', icon: <MessageSquare className="w-3 h-3" /> },
      qualifying: { label: 'Qualifying', class: 'bg-yellow-100 text-yellow-800', icon: <AlertCircle className="w-3 h-3" /> },
      booking: { label: 'Booking', class: 'bg-purple-100 text-purple-800', icon: <Calendar className="w-3 h-3" /> },
      booked: { label: 'Booked', class: 'bg-emerald-100 text-emerald-800', icon: <CheckCircle className="w-3 h-3" /> },
      closed: { label: 'Closed', class: 'bg-gray-100 text-gray-800', icon: <XCircle className="w-3 h-3" /> },
      spam: { label: 'Spam', class: 'bg-red-100 text-red-800', icon: <AlertCircle className="w-3 h-3" /> }
    }
    return configs[status] || configs.new
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    )
  }

  if (!conversation) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900">Conversation not found</h3>
        <button onClick={() => router.push('/dashboard')} className="mt-4 text-blue-600 hover:underline">
          Back to dashboard
        </button>
      </div>
    )
  }

  const statusConfig = getStatusConfig(conversation.status)

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-lg transition">
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
              <div>
                <h1 className="text-lg font-bold text-gray-900">
                  {conversation.customer_name || formatPhone(conversation.customer_phone)}
                </h1>
                <p className="text-sm text-gray-500">{formatPhone(conversation.customer_phone)}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <span className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium',
                statusConfig.class
              )}>
                {statusConfig.icon}
                {statusConfig.label}
              </span>
              
              <div className="flex items-center gap-1">
                {conversation.status !== 'booked' && conversation.status !== 'closed' && conversation.status !== 'spam' && (
                  <select
                    value={conversation.status}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="qualifying">Qualifying</option>
                    <option value="booking">Booking</option>
                    <option value="booked">Booked ✓</option>
                    <option value="closed">Closed</option>
                    <option value="spam">Spam</option>
                  </select>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Messages */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-4xl mx-auto w-full">
        <div className="space-y-4" id="messages">
          {messages.length === 0 ? (
            <div className="text-center text-gray-500 py-12">
              <MessageSquare className="w-12 h-12 mx-auto text-gray-300 mb-3" />
              <p>No messages yet</p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={cn('flex', msg.direction === 'inbound' ? 'justify-start' : 'justify-end')}
              >
                <div
                  className={cn(
                    'max-w-[70%] px-4 py-2.5 rounded-2xl shadow-sm',
                    msg.direction === 'inbound'
                      ? 'bg-white border border-gray-200 rounded-bl-md'
                      : 'bg-blue-600 text-white rounded-br-md'
                  )}
                >
                  <p className="text-sm whitespace-pre-wrap">{msg.body}</p>
                  <div className={cn('flex items-center gap-2 mt-1 text-xs', msg.direction === 'inbound' ? 'text-gray-400' : 'text-blue-100')}>
                    <span>{formatTime(msg.created_at)}</span>
                    {msg.ai_generated && <span className="flex items-center gap-1">🤖 AI</span>}
                    {msg.direction === 'outbound' && msg.status !== 'delivered' && (
                      <span className="flex items-center gap-1">{msg.status}</span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
          
          {/* Auto-scroll anchor */}
          <div id="bottom" />
        </div>

        {/* Composer */}
        <div className="mt-6 bg-white rounded-xl border border-gray-200 p-4 sticky bottom-0">
          <form onSubmit={handleSendMessage} className="flex gap-3">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type a message..."
              className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={sending}
            />
            <button
              type="submit"
              disabled={sending || !newMessage.trim()}
              className={cn(
                'px-5 py-2.5 rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed',
                sending ? 'bg-gray-400' : 'bg-blue-600 text-white hover:bg-blue-700'
              )}
            >
              {sending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}