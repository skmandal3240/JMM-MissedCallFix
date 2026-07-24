// AI Prompt Templates for MissedCallFix
import { OpenAI } from 'openai'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! })

export interface BusinessContext {
  businessName: string
  businessType: string // 'plumbing' | 'hvac' | 'electrical' | 'dental' | 'general'
  serviceArea: string // 'Dallas metro' | 'Austin area' | etc.
  services: Array<{ name: string; duration: number; price?: number }>
  calendarLink?: string
  customerPhone: string
  conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>
  currentState: Record<string, any>
}

export interface IntentResult {
  intent: 'greeting' | 'service_inquiry' | 'booking' | 'urgent' | 'pricing' | 'availability' | 'not_interested' | 'spam' | 'wrong_number' | 'callback_request'
  entities: Record<string, any>
  confidence: number
}

// Extract intent from customer message
export async function extractIntent(message: string, context: BusinessContext): Promise<IntentResult> {
  const systemPrompt = `You are an intent classifier for a local ${context.businessType} business. 
Classify the customer's message into ONE intent and extract entities.

Intents:
- greeting: First message, saying hi
- service_inquiry: Asking about services, what you do
- booking: Wants to schedule/book an appointment
- urgent: Emergency/urgent need (leak, no heat, etc.)
- pricing: Asking about cost/price/estimate
- availability: Asking when you're open/available
- not_interested: "Not interested", "stop", "unsubscribe"
- spam: Obvious spam/scam
- wrong_number: "Wrong number", "who is this"
- callback_request: "Call me back", "call me at X"

Respond ONLY with JSON: { "intent": "...", "entities": {...}, "confidence": 0.95 }`

  const userPrompt = `Business: ${context.businessName} (${context.businessType})
Service area: ${context.serviceArea}
Services: ${context.services.map(s => s.name).join(', ')}
Customer: ${context.customerPhone}
History: ${context.conversationHistory.map(m => `${m.role}: ${m.content}`).join('\n')}
Current state: ${JSON.stringify(context.currentState)}

Customer message: "${message}"

Classify this message.`

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0.1,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ]
    })

    const result = JSON.parse(response.choices[0].message.content || '{}')
    return {
      intent: result.intent || 'service_inquiry',
      entities: result.entities || {},
      confidence: result.confidence || 0.8
    }
  } catch (error) {
    console.error('Intent extraction error:', error)
    return { intent: 'service_inquiry', entities: {}, confidence: 0.5 }
  }
}

// Generate contextual SMS response
export async function generateSMSResponse(context: BusinessContext): Promise<string> {
  const systemPrompt = `You are an AI assistant for ${context.businessName}, a ${context.businessType} business serving ${context.serviceArea}.

RULES:
1. Keep responses under 160 characters (1 SMS segment) when possible
2. Sound human, conversational, not robotic
3. Always move toward: qualify need → offer booking → get commitment
4. Use the business's services to be specific
5. If calendar link exists, include it naturally when booking intent detected
6. Never mention you're AI
7. Match the business type tone: ${context.businessType === 'plumbing' ? 'direct, practical' : context.businessType === 'hvac' ? 'professional, reassuring' : 'friendly, helpful'}

SERVICES: ${context.services.map(s => `${s.name}${s.price ? ` ($${s.price})` : ''}`).join(', ')}
CALENDAR: ${context.calendarLink || 'Not available - ask for preferred time'}
CURRENT STATE: ${JSON.stringify(context.currentState)}

CONVERSATION HISTORY:
${context.conversationHistory.map(m => `${m.role}: ${m.content}`).join('\n')}

Generate ONE response as the business.`

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0.7,
      max_tokens: 200,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: 'Generate the next response.' }
      ]
    })

    return response.choices[0].message.content?.trim() || 'Thanks for reaching out! How can we help?'
  } catch (error) {
    console.error('SMS generation error:', error)
    return 'Thanks for contacting us! What service do you need?'
  }
}

// First message after missed call
export async function generateFirstMissedCallMessage(context: BusinessContext): Promise<string> {
  const serviceNames = context.services.slice(0, 3).map(s => s.name).join(', ')
  
  // If business has custom first message, use it
  if (context.currentState?.custom_first_message) {
    return context.currentState.custom_first_message
      .replace('{business}', context.businessName)
      .replace('{services}', serviceNames)
  }

  // Default templates by business type
  const templates: Record<string, string[]> = {
    plumbing: [
      `Hey! This is ${context.businessName}. Saw you called — need a plumber for ${serviceNames}? Reply YES and I'll get you booked.`,
      `Hi, ${context.businessName} here. Missed your call. Need help with ${serviceNames}? Text back and we'll schedule it.`
    ],
    hvac: [
      `Hi, this is ${context.businessName}. You called about HVAC — need ${serviceNames}? Reply and I'll book a tech.`,
      `Hey! ${context.businessName} here. Missed your call. AC/heating issue? Text back, we'll get someone out.`
    ],
    electrical: [
      `Hi, ${context.businessName}. You called — electrical issue? We do ${serviceNames}. Reply YES to book.`,
      `Hey, ${context.businessName} here. Missed your call. Need an electrician for ${serviceNames}? Text back.`
    ],
    dental: [
      `Hi, this is ${context.businessName}. You called our office — need to schedule ${serviceNames}? Reply and we'll book you.`,
      `Hey! ${context.businessName} here. Missed your call. Need a cleaning, checkup, or ${serviceNames}? Text back.`
    ],
    general: [
      `Hi! This is ${context.businessName}. You called us — need help with ${serviceNames}? Reply and we'll get you scheduled.`,
      `Hey, ${context.businessName} here. Missed your call. What can we help with? ${serviceNames}? Text back!`
    ]
  }

  const typeTemplates = templates[context.businessType] || templates.general
  return typeTemplates[Math.floor(Math.random() * typeTemplates.length)]
}

// Check if we should send calendar link
export async function shouldBookAppointment(context: BusinessContext): Promise<boolean> {
  if (!context.calendarLink) return false
  
  const lastUserMsg = context.conversationHistory.filter(m => m.role === 'user').pop()
  if (!lastUserMsg) return false

  const bookingKeywords = ['book', 'schedule', 'appointment', 'when', 'available', 'time', 'come out', 'come by', 'yes', 'ok', 'sure', 'book it']
  const lowerMsg = lastUserMsg.content.toLowerCase()
  
  return bookingKeywords.some(kw => lowerMsg.includes(kw))
}

// Business-type specific prompt additions
export function getBusinessTypeContext(businessType: string): string {
  const contexts: Record<string, string> = {
    plumbing: `You're a plumbing business. Common issues: leaks, clogs, water heaters, sewer lines, fixtures. 
Urgency language: "leak", "flooding", "no water", "burst" = EMERGENCY.
Booking: need address, access details, preferred time window.`,
    hvac: `You're an HVAC business. Common issues: AC not cooling, heat not working, maintenance, installs.
Urgency: "no heat" in winter, "no AC" in 90°F+ = EMERGENCY.
Booking: need system type, age if known, preferred time.`,
    electrical: `You're an electrical business. Common issues: outlets not working, panel upgrades, lighting, EV chargers.
Urgency: "sparking", "smoke", "power out" = EMERGENCY.
Booking: need issue description, panel access, preferred time.`,
    dental: `You're a dental office. Services: cleaning, exams, fillings, crowns, emergencies.
Urgency: "toothache", "broken tooth", "swelling" = SAME DAY.
Booking: need new/returning patient, insurance, preferred days/times.`
  }
  return contexts[businessType] || contexts.general || ''
}