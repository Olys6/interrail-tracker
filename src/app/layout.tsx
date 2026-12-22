import type { Metadata } from 'next'
import localFont from 'next/font/local'
import './globals.css'

const geistSans = localFont({
  src: './fonts/GeistVF.woff',
  variable: '--font-geist-sans',
  weight: '100 900',
})

// The homepage is pre-rendered, so there's no request to take the host from:
// without this, link previews would point the og:image at localhost.
const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : 'https://interrail-tracker.vercel.app'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Oliver's Interrail Trip",
  description: 'A summer of trains across Europe: the route, the stops and the photos.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} font-sans antialiased`}>{children}</body>
    </html>
  )
}
