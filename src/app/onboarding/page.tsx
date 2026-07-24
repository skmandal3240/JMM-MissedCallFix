'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Phone, Calendar, MapPin, Clock, Building2, Save, Loader2, Check, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Service {
  id: string
  name: string
  duration: number
  price: number
}

interface BusinessData {
  name: string
  business_type: string
  service_area: string
  phone_number: string
  services: Service[]
  hours: Record<string, string>
  timezone: string
  cal_com_link: string
  custom_first_message: string
}

const BUSINESS_TYPES = [
  { value: 'plumbing', label: 'Plumbing', icon: '🔧' },
  { value: 'hvac', label: 'HVAC', icon: '❄️' },
  { value: 'electrical', label: 'Electrical', icon: '⚡' },
  { value: 'dental', label: 'Dental', icon: '🦷' },
  { value: 'general', label: 'General Services', icon: '🛠️' }
]

const TIMEZONES = [
  'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
  'America/Phoenix', 'America/Anchorage', 'Pacific/Honolulu'
]

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
const DAY_LABELS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export default function Onboarding() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [data, setData] = useState<BusinessData>({
    name: '',
    business_type: 'plumbing',
    service_area: '',
    phone_number: '',
    services: [
      { id: '1', name: '', duration: 60, price: 0 },
      { id: '2', name: '', duration: 60, price: 0 }
    ],
    hours: {},
    timezone: 'America/Chicago',
    cal_com_link: '',
    custom_first_message: ''
  })

  const updateField = (field: keyof BusinessData, value: any) => {
    setData(prev => ({ ...prev, [field]: value }))
    setError('')
  }

  const updateService = (index: number, field: keyof Service, value: any) => {
    setData(prev => {
      const services = [...prev.services]
      services[index] = { ...services[index], [field]: value }
      return { ...prev, services }
    })
  }

  const addService = () => {
    setData(prev => ({
      ...prev,
      services: [...prev.services, { id: Date.now().toString(), name: '', duration: 60, price: 0 }]
    }))
  }

  const removeService = (index: number) => {
    if (data.services.length <= 1) return
    setData(prev => ({
      ...prev,
      services: prev.services.filter((_, i) => i !== index)
    }))
  }

  const updateHours = (day: string, value: string) => {
    setData(prev => ({
      ...prev,
      hours: { ...prev.hours, [day]: value }
    }))
  }

  const validateStep = () => {
    if (step === 1) {
      if (!data.name.trim()) return 'Business name is required'
      if (!data.business_type) return 'Select business type'
      if (!data.service_area.trim()) return 'Service area is required'
      if (!data.phone_number.trim()) return 'Twilio phone number is required'
    }
    if (step === 2) {
      const hasValidService = data.services.some(s => s.name.trim())
      if (!hasValidService) return 'Add at least one service'
    }
    if (step === 3) {
      if (!data.cal_com_link.trim()) return 'Cal.com booking link is required'
    }
    return null
  }

  const handleNext = () => {
    const validationError = validateStep()
    if (validationError) {
      setError(validationError)
      return
    }
    if (step < 4) setStep(step + 1)
  }

  const handleBack = () => {
    if (step > 1) setStep(step - 1)
  }

  const handleSubmit = async () => {
    const validationError = validateStep()
    if (validationError) {
      setError(validationError)
      return
    }

    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })

      const result = await res.json()

      if (!res.ok) throw new Error(result.error || 'Failed to save')

      router.push('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const steps = [
    { num: 1, label: 'Business Info', icon: Building2 },
    { num: 2, label: 'Services', icon: Phone },
    { num: 3, label: 'Booking & Hours', icon: Calendar },
    { num: 4, label: 'AI Settings', icon: Save }
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Progress Bar */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {steps.map((s, i) => (
              <div key={s.num} className="flex items-center">
                <div className={cn(
                  'flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium transition',
                  step > s.num ? 'bg-blue-600 text-white' :
                  step === s.num ? 'bg-blue-600 text-white' :
                  'bg-gray-200 text-gray-500'
                )}>
                  {step > s.num ? <Check className="w-4 h-4" /> : s.num}
                </div>
                {i < steps.length - 1 && (
                  <div className={cn(
                    'w-16 h-0.5 mx-2',
                    step > s.num ? 'bg-blue-600' : 'bg-gray-200'
                  )} />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-between text-xs text-gray-500">
            {steps.map(s => (
              <span key={s.num} className={cn(
                'w-20 text-center',
                step === s.num && 'font-medium text-blue-600'
              )}>
                {s.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Form Content */}
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sm:p-8">
          {/* Step 1: Business Info */}
          {step === 1 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-gray-900">Business Information</h2>
              <p className="text-gray-500">Basic details about your business</p>

              {error && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Business Name *</label>
                <input
                  type="text"
                  value={data.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="Mike's Plumbing"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Business Type *</label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {BUSINESS_TYPES.map(type => (
                    <button
                      type="button"
                      onClick={() => updateField('business_type', type.value)}
                      className={cn(
                        'p-4 rounded-lg border-2 text-center transition',
                        data.business_type === type.value
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      )}
                    >
                      <div className="text-2xl mb-1">{type.icon}</div>
                      <div className="font-medium text-gray-900">{type.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Service Area *</label>
                <input
                  type="text"
                  value={data.service_area}
                  onChange={(e) => updateField('service_area', e.target.value)}
                  placeholder="Dallas-Fort Worth Metro"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Twilio Phone Number *</label>
                <input
                  type="tel"
                  value={data.phone_number}
                  onChange={(e) => updateField('phone_number', e.target.value)}
                  placeholder="+1 (214) 555-0123"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <p className="text-xs text-gray-500 mt-1">E.164 format (from your Twilio console)</p>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  onClick={handleNext}
                  className="px-6 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition"
                >
                  Continue
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Services */}
          {step === 2 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-gray-900">Services You Offer</h2>
              <p className="text-gray-500">Add services so the AI can qualify and book the right jobs</p>

              {data.services.map((service, index) => (
                <div key={service.id} className="border border-gray-200 rounded-lg p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium text-gray-900">Service #{index + 1}</h3>
                    {data.services.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeService(index)}
                        className="text-red-500 hover:text-red-700 text-sm"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Service Name *</label>
                      <input
                        type="text"
                        value={service.name}
                        onChange={(e) => updateService(index, 'name', e.target.value)}
                        placeholder="Emergency Leak Repair"
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Duration (min)</label>
                      <input
                        type="number"
                        value={service.duration}
                        onChange={(e) => updateService(index, 'duration', parseInt(e.target.value) || 0)}
                        min={15}
                        max={480}
                        step={15}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Price ($)</label>
                      <input
                        type="number"
                        value={service.price}
                        onChange={(e) => updateService(index, 'price', parseFloat(e.target.value) || 0)}
                        min={0}
                        step={0.01}
                        className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addService}
                className="w-full py-2.5 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-blue-400 hover:text-blue-600 transition"
              >
                + Add Another Service
              </button>

              <div className="flex justify-between">
                <button
                  onClick={handleBack}
                  className="px-6 py-2.5 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50"
                >
                  Back
                </button>
                <button
                  onClick={handleNext}
                  className="px-6 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
                >
                  Continue
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Booking & Hours */}
          {step === 3 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-gray-900">Booking & Availability</h2>
              <p className="text-gray-500">Connect your calendar and set business hours</p>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cal.com Booking Link *</label>
                <input
                  type="url"
                  value={data.cal_com_link}
                  onChange={(e) => updateField('cal_com_link', e.target.value)}
                  placeholder="https://cal.com/your-business"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <p className="text-xs text-gray-500 mt-1">Get this from your Cal.com event type settings</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Timezone</label>
                <select
                  value={data.timezone}
                  onChange={(e) => updateField('timezone', e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {TIMEZONES.map(tz => (
                    <option key={tz} value={tz}>{tz.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">Business Hours</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {DAYS.map((day, i) => (
                    <div key={day}>
                      <label className="block text-xs font-medium text-gray-500 mb-1 capitalize">{DAY_LABELS[i]}</label>
                      <input
                        type="text"
                        value={data.hours[day] || ''}
                        onChange={(e) => updateHours(day, e.target.value)}
                        placeholder="9-17"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                      <p className="text-xs text-gray-400 mt-1">Closed if empty</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-between">
                <button
                  onClick={handleBack}
                  className="px-6 py-2.5 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50"
                >
                  Back
                </button>
                <button
                  onClick={handleNext}
                  className="px-6 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700"
                >
                  Continue
                </button>
              </div>
            </div>
          )}

          {/* Step 4: AI Settings */}
          {step === 4 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-gray-900">AI Settings</h2>
              <p className="text-gray-500">Customize how the AI responds to your customers</p>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Custom First Message (Optional)</label>
                <textarea
                  value={data.custom_first_message}
                  onChange={(e) => updateField('custom_first_message', e.target.value)}
                  placeholder="Hey! This is {business}. Saw you called — need help with {services}? Reply YES and I'll get you booked."
                  rows={3}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Use {business}, {services}, {calendar} as placeholders. Leave blank to use AI defaults.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">Brand Voice Examples (Optional)</label>
                <p className="text-sm text-gray-500 mb-3">Add 2-3 example replies so the AI learns your tone</p>
                {data.brand_voice_examples?.map((example, i) => (
                  <div key={i} className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={example}
                      onChange={(e) => {
                        const examples = [...data.brand_voice_examples]
                        examples[i] = e.target.value
                        updateField('brand_voice_examples', examples)
                      }}
                      placeholder="Example: 'Hey! Thanks for calling Mike's Plumbing. What's going on?'"
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => updateField('brand_voice_examples', [...(data.brand_voice_examples || []), ''])}
                  className="text-sm text-blue-600 hover:text-blue-700"
                >
                  + Add Example
                </button>
              </div>

              {error && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {error}
                </div>
              )}

              <div className="flex justify-between pt-4 border-t">
                <button
                  onClick={handleBack}
                  className="px-6 py-2.5 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50"
                >
                  Back
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="px-6 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Complete Setup
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}