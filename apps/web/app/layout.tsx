import { brand, brandColor, brandColorCss } from '@reci/utils'
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { headers } from 'next/headers'
import localFont from 'next/font/local'
import { ThemeProvider } from '@/components/ThemeProvider'
import CookieBanner from '@/components/CookieBanner'
import { PostHogProvider } from '@/components/PostHogProvider'
import './globals.css'

const brandFont = localFont({
  src: './fonts/SchibstedGrotesk-latin-wght.woff2',
  weight: '400 900',
  variable: '--font-brand',
  display: 'swap',
})

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL?.startsWith('http://localhost')
  ? 'https://web-lilac-nine-19.vercel.app'
  : (process.env.NEXT_PUBLIC_APP_URL ?? 'https://web-lilac-nine-19.vercel.app')

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: `${brand.name} — AI-Powered Vehicle Rental in ${brand.city}`,
    template: `%s — ${brand.name}`,
  },
  description: `Book cars, vans, and trucks in ${brand.city} with AI-powered search. Instant confirmation, flexible extras, corporate accounts available.`,
  keywords: [`car rental ${brand.city}`, `vehicle hire ${brand.city}`, 'AI car rental', `van rental ${brand.city}`, `truck hire ${brand.city}`],
  authors: [{ name: `${brand.legalName}` }],
  openGraph: {
    type: 'website',
    locale: 'en_DE',
    url: BASE_URL,
    siteName: `${brand.name}`,
    title: `${brand.name} — AI-Powered Vehicle Rental in ${brand.city}`,
    description: `Book cars, vans, and trucks in ${brand.city} with AI-powered search. Instant confirmation, flexible extras, corporate accounts available.`,
  },
  twitter: {
    card: 'summary_large_image',
    title: `${brand.name} — AI-Powered Vehicle Rental in ${brand.city}`,
    description: `Book vehicles in ${brand.city} with AI-powered search.`,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get('x-nonce') ?? undefined

  return (
    <html lang="en" className={brandFont.variable} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: brandColorCss(brandColor) }} />
        {/* nonce is intentionally stripped from the client RSC payload by Next.js
            for security, so it will always mismatch on hydration — harmless, since
            only the server-rendered value needs to match the CSP header. */}
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `
          try {
            var t = localStorage.getItem('reci-theme') ||
              (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
            if (t === 'dark') document.documentElement.classList.add('dark');
          } catch(e) {}
        ` }} />
      </head>
      <body
        className="bg-[#F3F4F6] dark:bg-gray-950 transition-colors duration-150"
        style={{ fontFamily: 'var(--font-brand), system-ui, sans-serif' }}
      >
        <ThemeProvider>
          <Suspense fallback={null}>
            <PostHogProvider>
              {children}
            </PostHogProvider>
          </Suspense>
          <CookieBanner />
        </ThemeProvider>
      </body>
    </html>
  )
}
