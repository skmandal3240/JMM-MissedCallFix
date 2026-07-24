# MissedCallFix — AI-Powered Missed Call Recovery for Service Businesses

> **Turn missed calls into booked jobs automatically.** AI SMS agent qualifies leads and books appointments while you're on the job.

## The Problem

- **60-80%** of calls to service businesses go unanswered
- **85%** of callers don't leave voicemails
- Every missed call = lost revenue ($300-$5,000+ per job)

## The Solution

```
Customer calls → Misses you → Gets personalized SMS in 10 seconds
                                    ↓
                         AI qualifies: "What service? When?"
                                    ↓
                         Sends Cal.com booking link
                                    ↓
                         Job booked on your calendar
                                    ↓
                         You show up, get paid
```

## Features

| Feature | Description |
|---------|-------------|
| **Instant SMS Response** | Customer gets text within 10 seconds of missed call |
| **AI Qualification** | GPT-4o asks right questions, identifies service needed |
| **Calendar Booking** | Cal.com integration — jobs book directly to your calendar |
| **Spam Protection** | Smart filtering blocks robocalls/spam |
| **Revenue Tracking** | Dashboard shows jobs caught, revenue attributed |
| **Multi-Business** | One account manages multiple locations/phone numbers |
| **Custom AI Voice** | Train on your brand tone and common responses |

## Tech Stack

```
Frontend:    Next.js 15 (App Router) + TypeScript + Tailwind CSS
Auth:        Clerk
Database:    Supabase (PostgreSQL + Realtime + RLS)
Payments:    Stripe (Subscriptions + Webhooks)
SMS/Voice:   Twilio
AI:          OpenAI GPT-4o-mini (structured outputs)
Booking:     Cal.com
Email:       Resend
Deploy:      Vercel
Background:  Trigger.dev (for cron jobs)
```

## Quick Start

### Prerequisites

- Node.js 20+
- npm 10+
- Accounts: Supabase, Clerk, Stripe, Twilio, OpenAI, Cal.com, Vercel

### 1. Clone & Install

```bash
cd /root/jmm/missedcallfix
npm install
```

### 2. Environment Variables

```bash
cp .env.example .env.local
# Fill in all values (see .env.example for required keys)
```

### 3. Database Setup

```bash
# Go to Supabase Dashboard → SQL Editor
# Run the contents of supabase/schema.sql
```

### 4. Configure Webhooks

| Service | Webhook URL | Events |
|---------|-------------|--------|
| Twilio (Missed Call) | `https://your-domain/api/twilio/missed-call` | Voice calls |
| Twilio (SMS) | `https://your-domain/api/twilio/sms` | Incoming messages |
| Stripe | `https://your-domain/api/stripe/webhook` | All subscription events |
| Clerk | `https://your-domain/api/clerk/webhook` | User events |

### 5. Run Locally

```bash
npm run dev
# Opens http://localhost:3000
```

### 6. Deploy

```bash
# Push to GitHub → Connect to Vercel
# Add all environment variables in Vercel dashboard
# Deploy!
```

## Project Structure

```
missedcallfix/
├── src/
│   ├── app/
│   │   ├── (dashboard)/          # Protected dashboard routes
│   │   │   ├── dashboard/        # Conversations list
│   │   │   └── conversations/[id]/ # Conversation detail
│   │   ├── api/
│   │   │   ├── twilio/
│   │   │   │   ├── missed-call/  # Missed call webhook
│   │   │   │   └── sms/          # Inbound SMS webhook
│   │   │   ├── stripe/webhook/   # Stripe events
│   │   │   ├── onboarding/       # Business setup
│   │   │   └── dashboard/        # Dashboard API
│   │   ├── onboarding/           # 4-step setup wizard
│   │   ├── page.tsx              # Landing page
│   │   └── layout.tsx
│   ├── lib/
│   │   ├── ai.ts                 # OpenAI prompts & logic
│   │   ├── supabase.ts           # Client-side Supabase
│   │   ├── supabase-server.ts    # Server-side Supabase (cookies)
│   │   └── utils.ts              # cn() helper
│   └── components/               # Shared UI components
├── supabase/
│   └── schema.sql                # Complete database schema
├── .env.example                  # Environment template
└── package.json
```

## Database Schema

Key tables:
- **businesses** — Your customers (service businesses)
- **conversations** — Each missed call interaction
- **messages** — Every SMS in/out
- **usage_events** — Metering for billing
- **subscriptions** — Stripe sync

All tables have RLS policies scoped to the authenticated business.

## AI Prompt System

The AI uses structured prompts in `src/lib/ai.ts`:

1. **Intent Classification** — Extracts service, urgency, entities from customer messages
2. **Response Generation** — Context-aware SMS replies under 160 chars
3. **Business-Type Templates** — Plumbing/HVAC/Electrical/Dental specific language
4. **First Message Templates** — Optimized for conversion after missed call

## Pricing Plans

| Plan | Price | Best For | Includes |
|------|-------|----------|----------|
| **Starter** | $49/mo | Solo operators | 1 number, unlimited calls, AI SMS, Cal.com, dashboard |
| **Pro** | $99/mo | Teams (2-5 techs) | Up to 3 numbers, team dashboard, custom AI training |
| **Business** | $199/mo | Companies (5+ techs) | Unlimited numbers, multi-location, API access |

All plans: 7-day free trial, no credit card, cancel anytime.

## Distribution Channels

1. **Instagram DM** — Highest response rate for trades
2. **Facebook Groups** — r/Plumbing, r/HVAC, r/Electricians
3. **Cold Email** — Bookkeepers/accountants (white-label)
4. **AppSumo** — Launch week 3
5. **Trade Supply Partnerships** — Ferguson, Johnstone counter flyers

## Development Commands

```bash
# Start dev server
npm run dev

# Build for production
npm run build

# Run linting
npm run lint

# Database: apply schema
# (Run in Supabase SQL Editor)

# Test Twilio webhook locally
ngrok http 3000
# Update Twilio webhook to ngrok URL

# View Vercel logs
vercel logs --follow
```

## Key Metrics to Track

- **Activation Rate** — % of signups completing onboarding
- **Missed Call Capture Rate** — Calls → SMS sent
- **Conversation Rate** — SMS sent → customer replies
- **Booking Rate** — Conversations → Cal.com bookings
- **Revenue Per Business** — Monthly attributed revenue
- **Churn** — Monthly subscription cancellation rate

## Next Ideas (After MissedCallFix Hits $10k MRR)

1. **InvoiceGuard** — AI invoice matching + auto-chase ($49/mo + usage)
2. **ReviewReply** — AI review monitoring + replies ($39/mo/location)
3. **QuoteRush** — Voice/photo → instant trade quotes ($79-199/mo)
4. **Recella** — Dental patient reactivation ($199-499/mo)
5. **ChartPilot** — PT/OT/SLP AI SOAP scribe ($79-149/user/mo)

## License

MIT — Built for the trades.

---

**Built with ❤️ for plumbers, HVAC techs, electricians, and every service pro who's ever missed a call while under a sink.**