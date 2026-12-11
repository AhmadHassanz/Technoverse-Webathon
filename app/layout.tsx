import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter, Newsreader } from "next/font/google";
import { Providers } from "@/frontend/components/providers";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const THEME_SCRIPT = `try{var p=JSON.parse(localStorage.getItem("examcore:prefs")||"null");if(p){var d=document.documentElement;if(p.theme)d.dataset.theme=p.theme;if(p.fontScale)d.dataset.font=p.fontScale;}}catch(e){}`;

export const viewport: Viewport = {
  themeColor: "#1f3fd1",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "ExamCore — Secure Examinations",
  description:
    "Create, take and assess secure online examinations with clarity, integrity and control.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-theme="light"
      data-font="md"
      className={`${inter.variable} ${newsreader.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Apply the last-used theme before the first paint (avoids a flash of the wrong theme). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {/* Without JavaScript nothing would ever "scroll into view": show every section at once. */}
        <noscript
          dangerouslySetInnerHTML={{
            __html: "<style>.reveal,.word-rise{opacity:1!important;transform:none!important;filter:none!important;animation:none!important}</style>",
          }}
        />
      </head>
      <body className="min-h-full bg-parchment text-ink">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
