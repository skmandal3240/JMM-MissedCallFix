'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Conversation, Message, Phone, Calendar, AlertCircle, CheckCircle, Clock, XCircle, Send, MessageSquare, TrendingUp, Users, DollarSign, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function Dashboard() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all')

  const fetchConversations = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.set('limit', '50')
      params.set('offset', String(page * 50))
      if (statusFilter !== 'all') params.set('status', statusFilter)
      
      const res = await fetch(`/api/dashboard/conversations?${params}`)
      const data = await res.json()
      setConversations(data.conversations || [])
      setTotal(data.total || 0)
    } catch (error) {
      console.error('Failed to fetch conversations:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchConversations()
  }, [page, statusFilter])

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { label: string; class: string; icon: React.ReactNode }> = {
      new: { label: 'New', class: 'bg-blue-100 text-blue-800', icon: <Phone className="w-3 h-3" /> },
      active: { label: 'Active', class: 'bg-green-100 text-green-800', icon: <MessageSquare className="w-3 h-3" /> },
      qualifying: { label: 'Qualifying', class: 'bg-yellow-100 text-yellow-800', icon: <AlertCircle className="w-3 h-3" /> },
      booking: { label: 'Booking', class: 'bg-purple-100 text-purple-800', icon: <Calendar className="w-3 h-3" /> },
      booked: { label: 'Booked', class: 'bg-emerald-100 text-emerald-800', icon: <CheckCircle className="w-3 h-3" /> },
      closed: { label: 'Closed', class: 'bg-gray-100 text-gray-800', icon: <XCircle className="w-3 h-3" /> },
      spam: { label: 'Spam', class: 'bg-red-100 text-red-800', icon: <AlertCircle className="w-3 h-3" /> }
    }
    return badges[status] || badges.new
  }

  const formatTime = (dateString?: string) => {
    if (!dateString) return 'Never'
    const date = new Date(dateString)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    
    if (diff < 60000) return 'Just now'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
    return date.toLocaleDateString()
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <Phone className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold text-gray-900">MissedCallFix</h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-gray-50 rounded-lg text-sm text-gray-600">
                <TrendingUp className="w-4 h-4" />
                <span>{total} total conversations</span>
              </div>
              <a href="/onboarding" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition">
                Add Business
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Filters */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-medium text-gray-500">Filter:</span>
            {[
              { value: 'all', label: 'All' },
              { value: 'new', label: 'New' },
              { value: 'active', label: 'Active' },
              { value: 'qualifying', label: 'Qualifying' },
              { value: 'booking', label: 'Booking' },
              { value: 'booked', label: 'Booked ✓' },
              { value: 'closed', label: 'Closed' }
            ].map(filter => (
              <button
                key={filter.value}
                onClick={() => {
                  setStatusFilter(filter.value)
                  setPage(0)
                  const params = new URLSearchParams(searchParams.toString())
                  if (filter.value === 'all') params.delete('status')
                  else params.set('status', filter.value)
                  router.push(`/dashboard?${params.toString()}`)
                }}
                className={cn(
                  'px-3 py-1.5 rounded-full text-sm font-medium transition',
                  statusFilter === filter.value
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Conversations Table */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {conversations.length === 0 ? (
          <div className="text-center py-16">
            <Phone className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No conversations yet</h3>
            <p className="text-gray-500 mb-6">When customers call and you miss them, they'll appear here.</p>
            <a href="/onboarding" className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
              <Phone className="w-4 h-4" />
              Set up your business
            </a>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left text-sm font-medium text-gray-500 border-b border-gray-200">
                    <th className="pb-3 pr-4 w-40">Customer</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 pr-4">Last Activity</th>
                    <th className="pb-3 pr-4">Messages</th>
                    <th className="pb-3 pr-4">Booking</th>
                    <th className="pb-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {conversations.map((convo) => {
                    const badge = getStatusBadge(convo.status)
                    return (
                      <tr key={convo.id} className="hover:bg-gray-50 transition">
                        <td className="py-4 pr-4">
                          <div className="font-medium text-gray-900">{formatPhone(convo.customer_phone)}</div>
                          {convo.customer_name && (
                            <div className="text-sm text-gray-500">{convo.customer_name}</div>
                          )}
                        </td>
                        <td className="py-4 pr-4">
                          <span className={cn(
                            'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium',
                            badge.class
                          )}>
                            {badge.icon}
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-4 pr-4 text-sm text-gray-500">
                          {formatTime(convo.last_inbound_at || convo.last_outbound_at || convo.created_at)}
                        </td>
                        <td className="py-4 pr-4 text-sm text-gray-500">
                          {convo.message_count}
                        </td>
                        <td className="py-4 pr-4">
                          {convo.booked_at ? (
                            <span className="inline-flex items-center gap-1 text-sm text-emerald-600 font-medium">
                              <CheckCircle className="w-3 h-3" />
                              Booked
                            </span>
                          ) : convo.status === 'booking' ? (
                            <span className="inline-flex items-center gap-1 text-sm text-purple-600 font-medium">
                              <Calendar className="w-3 h-3" />
                              In progress
                            </span>
                          ) : (
                            <span className="text-sm text-gray-400">—</span>
                          )}
                        </td>
                        <td className="py-4">
                          <a
                            href={`/dashboard/conversations/${convo.id}`}
                            className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                          >
                            View
                          </a>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {total > 50 && (
              <div className="flex items-center justify-between mt-6">
                <div className="text-sm text-gray-500">
                  Showing {page * 50 + 1} to {Math.min((page + 1) * 50, total)} of {total}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage(p => Math.max(0, p - 1))}
                    disabled={page === 0}
                    className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setPage(p => p + 1)}
                    disabled={(page + 1) * 50 >= total}
                    className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}