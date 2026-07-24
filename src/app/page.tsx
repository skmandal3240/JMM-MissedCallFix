'use client'

import Link from 'next/link'
import { Phone, CheckCircle, DollarSign, Zap, MessageSquare, Calendar, Shield, Smartphone, TrendingUp } from 'lucide-react'

const features = [
  { icon: Phone, title: 'Instant Callback', desc: 'Customer calls → misses you → gets a personalized SMS in 10 seconds. No voicemail, no wait.' },
  { icon: MessageSquare, title: 'AI Qualifies & Books', desc: 'Our AI asks the right questions, identifies the service needed, and sends your Cal.com booking link.' },
  { icon: Calendar, title: 'Calendar Integration', desc: 'Jobs book directly into your calendar. You just show up and get paid.' },
  { icon: Shield, title: 'Spam Protection', desc: 'Smart filtering blocks spam calls. Only real customers get through to your calendar.' },
  { icon: Smartphone, title: 'Works on Any Phone', desc: 'No app for customers. Just SMS. Works on flip phones, iPhones, Android — everything.' },
  { icon: TrendingUp, title: 'Revenue Tracking', desc: 'See exactly how many jobs and dollars came from missed calls. ROI is obvious.' },
]

const testimonials = [
  { name: 'Mike Rodriguez', business: 'Rodriguez Plumbing, Dallas', quote: 'First week caught 3 water heater jobs I would\'ve missed. That\'s $4,200 revenue for $49. Math is stupid simple.', jobs: 12, revenue: '$18,400' },
  { name: 'Sarah Chen', business: 'Cool Breeze HVAC, Austin', quote: 'The AI sounds just like my office manager. Customers don\'t know it\'s automated until I tell them.', jobs: 8, revenue: '$12,600' },
  { name: 'James Wilson', business: 'Wilson Electric, Fort Worth', quote: 'Setup took 6 minutes. First missed call that night booked a $800 panel upgrade while I was at dinner.', jobs: 15, revenue: '$23,100' },
]

const pricing = [
  { name: 'Starter', price: 49, period: '/month', desc: 'Perfect for solo operators', features: ['1 Twilio phone number', 'Unlimited missed calls', 'AI SMS conversations', 'Cal.com booking integration', 'Dashboard & analytics', '7-day free trial'], popular: false },
  { name: 'Pro', price: 99, period: '/month', desc: 'For growing teams (2-5 techs)', features: ['Everything in Starter', 'Up to 3 phone numbers', 'Team dashboard access', 'Custom AI voice training', 'Priority support', 'Advanced reporting'], popular: true },
  { name: 'Business', price: 199, period: '/month', desc: 'For established companies (5+ techs)', features: ['Everything in Pro', 'Unlimited phone numbers', 'Multi-location support', 'API access', 'Dedicated Slack channel', 'Custom integrations'], popular: false },
]

export default function LandingPage() {
  return (
    <div className="font-sans antialiased">
      {/* Hero */}
      <section className="relative bg-gradient-to-b from-blue-600 via-blue-700 to-blue-900 text-white pt-20 pb-32 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-500/20 to-transparent" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 rounded-full mb-8 border border-white/20">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
              </span>
              <span className="text-sm font-medium">Live demo available — try calling our demo line</span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-6">
              Never Lose a Job to a{' '}
              <span className="text-yellow-300">Missed Call</span> Again
            </h1>
            <p className="text-lg sm:text-xl text-blue-100 mb-10 max-w-2xl mx-auto leading-relaxed">
              60-80% of calls to service businesses go unanswered. 85% of those callers never leave a voicemail.
              MissedCallFix texts them back instantly, qualifies the lead, and books the job — while you&apos;re busy working.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
              <Link href="/onboarding" className="w-full sm:w-auto px-8 py-4 bg-white text-blue-700 font-semibold rounded-lg hover:bg-blue-50 transition-all shadow-lg hover:shadow-xl">
                Start 7-Day Free Trial
              </Link>
              <Link href="#demo" className="w-full sm:w-auto px-8 py-4 bg-white/10 text-white font-semibold rounded-lg hover:bg-white/20 transition-all border border-white/30">
                Watch 2-Min Demo
              </Link>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-8 text-sm text-blue-200">
              <div className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-green-400" /><span>No credit card to start</span></div>
              <div className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-green-400" /><span>Cancel anytime</span></div>
              <div className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-green-400" /><span>Setup in 5 minutes</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* Demo Steps */}
      <section id="demo" className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">See It In Action</h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">This is exactly what happens when someone calls a MissedCallFix business after hours</p>
          </div>
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6"><Phone className="w-8 h-8 text-blue-600" /></div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">1. Customer Calls</h3>
              <p className="text-gray-600">It&apos;s 8:47 PM. Homeowner has a burst pipe. Calls your number — you&apos;re on another job.</p>
              <div className="mt-6 p-4 bg-gray-50 rounded-lg text-left">
                <p className="font-mono text-sm text-gray-500">📞 Incoming: +1 (214) 555-0147</p>
                <p className="font-mono text-sm text-gray-500 mt-1">⏰ 8:47 PM • No answer</p>
                <p className="font-mono text-sm text-red-500 mt-1">❌ Missed call</p>
              </div>
            </div>
            <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 text-center">
              <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-6"><Zap className="w-8 h-8 text-yellow-600" /></div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">2. AI Texts Back Instantly</h3>
              <p className="text-gray-600">Within 10 seconds, they get a personalized SMS from your business.</p>
              <div className="mt-6 p-4 bg-gray-50 rounded-lg text-left max-w-xs mx-auto">
                <div className="bg-blue-600 text-white rounded-2xl px-4 py-3 mb-2 rounded-bl-sm max-w-[80%]">Hey! This is Mike&apos;s Plumbing. Saw you called — got a leak or emergency? Reply YES and I&apos;ll get a tech dispatched.</div>
                <div className="bg-gray-200 text-gray-800 rounded-2xl px-4 py-3 mb-2 rounded-br-sm max-w-[80%] ml-auto">YES — burst pipe in kitchen!</div>
                <div className="bg-blue-600 text-white rounded-2xl px-4 py-3 rounded-bl-sm max-w-[80%]">Yikes! Emergency leak = top priority. I&apos;ve got a 2-hr window tomorrow 8-10 AM or 1-3 PM. Pick a slot: cal.com/mikes-plumbing/emergency</div>
              </div>
            </div>
            <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6"><CheckCircle className="w-8 h-8 text-green-600" /></div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">3. Job Booked</h3>
              <p className="text-gray-600">Customer picks a time. You get notified. Job is on the calendar.</p>
              <div className="mt-6 p-4 bg-green-50 rounded-lg text-left">
                <p className="font-semibold text-green-800">✅ Booked: Emergency Leak Repair</p>
                <p className="text-green-700 mt-1">📅 Tomorrow 8:00 AM | 📍 123 Main St</p>
                <p className="text-green-700">💰 Estimated: $350-500 | 👤 Mrs. Johnson</p>
                <p className="text-green-600 text-sm mt-2">Added to your calendar automatically</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">Built for Service Businesses</h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">Every feature designed around how plumbers, HVAC techs, electricians, and contractors actually work</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, i) => (
              <div key={i} className="group p-6 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                  <feature.icon className="w-6 h-6 text-blue-600 group-hover:text-white" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">Real Results from Real Pros</h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">Service businesses using MissedCallFix to capture revenue they used to lose</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {testimonials.map((t, i) => (
              <div key={i} className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
                <div className="flex items-center gap-2 mb-4"><DollarSign className="w-5 h-5 text-green-500" /><span className="text-sm font-medium text-gray-500">Revenue Tracked</span></div>
                <p className="text-lg text-gray-700 mb-6 italic">"{t.quote}"</p>
                <div className="border-t border-gray-100 pt-4">
                  <p className="font-semibold text-gray-900">{t.name}</p>
                  <p className="text-sm text-gray-500">{t.business}</p>
                  <div className="flex gap-6 mt-4 text-sm">
                    <span className="font-medium text-gray-900">{t.jobs}+ jobs caught</span>
                    <span className="font-medium text-green-600">{t.revenue} revenue</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">Simple, Transparent Pricing</h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">Start free. Cancel anytime. No contracts. ROI positive from job #1.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {pricing.map((plan) => (
              <div key={plan.name} className={`relative p-8 rounded-2xl transition-all ${plan.popular ? 'bg-blue-600 text-white shadow-xl ring-4 ring-blue-200 scale-105 z-10' : 'bg-gray-50 border border-gray-200 hover:border-blue-300'}`}>
                {plan.popular && <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-yellow-400 text-gray-900 text-sm font-bold rounded-full">Most Popular</div>}
                <h3 className={`text-xl font-bold mb-2 ${plan.popular ? 'text-white' : 'text-gray-900'}`}>{plan.name}</h3>
                <div className="mb-6">
                  <span className={`text-4xl font-bold ${plan.popular ? 'text-white' : 'text-gray-900'}`}>${plan.price}</span>
                  <span className={`text-gray-400 ${plan.popular ? 'text-blue-200' : ''}`}>{plan.period}</span>
                </div>
                <p className={`text-sm mb-8 ${plan.popular ? 'text-blue-100' : 'text-gray-600'}`}>{plan.desc}</p>
                <ul className="space-y-3 mb-8">
                  {plan.features.map((feat, i) => (
                    <li key={i} className="flex items-center gap-3">
                      <CheckCircle className={`w-5 h-5 flex-shrink-0 ${plan.popular ? 'text-green-300' : 'text-green-500'}`} />
                      <span className={`text-sm ${plan.popular ? 'text-blue-50' : 'text-gray-700'}`}>{feat}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/onboarding" className={`w-full py-3 px-6 rounded-lg font-semibold text-center block transition-all ${plan.popular ? 'bg-white text-blue-600 hover:bg-blue-50' : 'bg-blue-600 text-white hover:bg-blue-700'}`}>
                  {plan.name === 'Business' ? 'Contact Sales' : 'Start Free Trial'}
                </Link>
              </div>
            ))}
          </div>
          <p className="text-center text-gray-500 mt-10 text-sm">All plans include 7-day free trial • No credit card required • Cancel anytime</p>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-gradient-to-r from-blue-600 to-blue-800 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold mb-6">Ready to Stop Losing Jobs?</h2>
          <p className="text-xl text-blue-100 mb-10 max-w-2xl mx-auto">Join 200+ service businesses capturing revenue they used to lose. Setup takes 5 minutes. First job pays for the year.</p>
          <Link href="/onboarding" className="inline-flex items-center gap-2 px-8 py-4 bg-white text-blue-700 font-semibold text-lg rounded-lg hover:bg-blue-50 transition shadow-lg">
            <Zap className="w-5 h-5" />
            Start Free Trial — No Credit Card
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8 mb-12">
            <div>
              <div className="flex items-center gap-2 mb-4"><Phone className="w-6 h-6 text-blue-400" /><span className="font-bold text-white text-lg">MissedCallFix</span></div>
              <p className="text-sm">AI that catches every missed call, qualifies the lead, and books the job.</p>
            </div>
            <div><h4 className="font-semibold text-white mb-4">Product</h4><ul className="space-y-2 text-sm"><li><a href="#" className="hover:text-white">Features</a></li><li><a href="#" className="hover:text-white">Pricing</a></li><li><a href="#" className="hover:text-white">Integrations</a></li><li><a href="#" className="hover:text-white">API Docs</a></li></ul></div>
            <div><h4 className="font-semibold text-white mb-4">Resources</h4><ul className="space-y-2 text-sm"><li><a href="#" className="hover:text-white">Blog</a></li><li><a href="#" className="hover:text-white">Help Center</a></li><li><a href="#" className="hover:text-white">Community</a></li><li><a href="#" className="hover:text-white">ROI Calculator</a></li></ul></div>
            <div><h4 className="font-semibold text-white mb-4">Company</h4><ul className="space-y-2 text-sm"><li><a href="#" className="hover:text-white">About</a></li><li><a href="#" className="hover:text-white">Careers</a></li><li><a href="#" className="hover:text-white">Privacy</a></li><li><a href="#" className="hover:text-white">Terms</a></li></ul></div>
          </div>
          <div className="border-t border-gray-800 pt-8 text-center text-sm"><p>© 2026 MissedCallFix. Built for the trades.</p></div>
        </div>
      </footer>
    </div>
  )
}
