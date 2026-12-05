import type { Metadata } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "Sigamit — Personal Vehicle Log",
    template: "%s | Sigamit",
  },
  description: "Keep maintenance, fuel, expenses, and private documents organized in one timeline per vehicle.",
  applicationName: "Sigamit",
  openGraph: {
    type: "website",
    siteName: "Sigamit",
    title: "Sigamit — Personal Vehicle Log",
    description: "Keep maintenance, fuel, expenses, and private documents organized in one timeline per vehicle.",
  },
  twitter: { card: "summary", title: "Sigamit — Personal Vehicle Log" },
};

const themeInitScript = `(function(){try{var t=localStorage.getItem("sigamit-theme");document.documentElement.dataset.theme=(t==="light"||t==="dark"||t==="system")?t:"dark";}catch(e){document.documentElement.dataset.theme="dark";}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable} data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
