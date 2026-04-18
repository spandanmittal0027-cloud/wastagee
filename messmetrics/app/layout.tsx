import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'MessMetrics — Food Waste Tracker',
  description: 'Track and reduce food wastage in mess facilities',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
