import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { WebVitals } from "@/components/web-vitals";
import GlobalSquircles from "@/components/ui/GlobalSquircles";

export const metadata: Metadata = {
  title: "Hprime Messenger — Private & Secure Real-Time Chat",
  description: "Hprime Messenger provides secure, private 1-on-1 messaging, voice notes, file sharing, and video calls.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.json" />
      </head>
      <body className="font-sans antialiased">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          <WebVitals />
          {children}
          <GlobalSquircles />
        </ThemeProvider>
      </body>
    </html>
  );
}
