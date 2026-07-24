import { authMiddleware } from '@clerk/nextjs'

export default authMiddleware({
  publicRoutes: [
    '/',
    '/api/twilio/missed-call',
    '/api/twilio/inbound-sms',
    '/api/twilio/sms',
    '/api/stripe/webhook',
    '/api/clerk/webhook',
  ],
})

export const config = {
  matcher: ['/((?!.+\\.[\\w]+$|_next).*)', '/', '/(api|trpc)(.*)'],
}
