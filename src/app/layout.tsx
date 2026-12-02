import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "Buildemics Student Directory", template: "%s | Buildemics" },
  description:
    "A consent-first directory of Buildemics school students: their research, projects and skills. Browse, search and filter student profiles.",
  alternates: { canonical: "/" },
  openGraph: { siteName: "Buildemics Student Directory", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#FFFFFF", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="flex min-h-screen flex-col antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2"
        >
          Skip to content
        </a>
        <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
          <nav aria-label="Main" className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5">
            <Link href="/" className="flex items-center gap-2.5 text-ink">
              <svg aria-hidden viewBox="0 0 32 32" className="h-8 w-8">
                <rect width="32" height="32" rx="9" className="fill-spark" />
                <path d="M16 7l2.2 6.8L25 16l-6.8 2.2L16 25l-2.2-6.8L7 16l6.8-2.2z" fill="#fff" />
              </svg>
              <span className="text-lg font-bold tracking-tight">buildemics</span>
              <span className="hidden border-l border-line pl-2.5 text-sm text-muted sm:inline">Student Directory</span>
            </Link>
            <div className="flex items-center gap-1 text-sm sm:gap-2">
              <Link href="/students" className="rounded-full px-3 py-2 font-medium text-ink hover:text-spark">
                Students
              </Link>
              <Link
                href="/dashboard"
                className="rounded-full bg-spark px-4 py-2 font-semibold text-white hover:bg-deep sm:px-5"
              >
                My profile
              </Link>
            </div>
          </nav>
        </header>
        <main id="main" className="flex-1">
          {children}
        </main>
        <footer className="bg-ink text-chalk">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 text-sm sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-base font-bold tracking-tight text-white">buildemics</p>
              <p className="mt-1 max-w-md text-chalk/75">
                Profiles are public only with each student&apos;s consent, and can be withdrawn at any time.
              </p>
            </div>
            <ul className="flex gap-6 text-chalk/75">
              <li>
                <Link href="/students" className="hover:text-white">
                  Directory
                </Link>
              </li>
              <li>
                <a href="/llms.txt" className="hover:text-white">
                  llms.txt
                </a>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-white">
                  Privacy
                </Link>
              </li>
              <li>
                <a href="/sitemap.xml" className="hover:text-white">
                  Sitemap
                </a>
              </li>
            </ul>
          </div>
        </footer>
      </body>
    </html>
  );
}
