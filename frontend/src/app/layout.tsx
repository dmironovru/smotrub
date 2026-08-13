import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import Header from "@/components/Header"
import Sidebar from "@/components/Sidebar"

const inter = Inter({ subsets: ["latin", "cyrillic"] })

export const metadata: Metadata = {
  title: "Smotrub - Твой видеохостинг",
  description: "Смотри и делись видео",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ru">
      <body className={inter.className}>
        <Header />
        <div className="flex pt-16">
          <Sidebar isOpen={true} />
          <main className="flex-1 min-h-screen p-4">
            {children}
          </main>
        </div>
      </body>
    </html>
  )
}
