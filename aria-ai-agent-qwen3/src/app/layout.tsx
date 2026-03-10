import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/ThemeProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Aria - Local AI Voice & Code Assistant",
  description: "A powerful AI coding assistant with voice capabilities that runs locally using Ollama. Features voice input/output, code execution, and intelligent tools.",
  keywords: ["AI", "Voice Assistant", "Ollama", "Local AI", "Privacy", "LLM", "Code Assistant", "Programming", "Coding AI"],
  authors: [{ name: "Aria AI" }],
  icons: {
    icon: "/favicon.ico",
  },
  openGraph: {
    title: "Aria - Local AI Voice & Code Assistant",
    description: "Your private AI coding assistant running locally with voice capabilities and code execution",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
