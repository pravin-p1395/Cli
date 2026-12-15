import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'OK PAY',
  description: 'OK PAY - Secure Payment Platform',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <script src="https://telegram.org/js/telegram-web-app.js" />
      </head>
      <body>{children}</body>
    </html>
  )
}
