import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import "./design-system.css";
import { LocalActivityProvider } from "@/components/assessment/local-activity";
import { AuthProvider } from "@/components/account/auth-provider";
import { SiteHeader } from "@/components/site-header";
export const metadata: Metadata = {
  icons: {
    icon: [
      {
        url: "/brand/burhan-icon-16.png?v=b13",
        sizes: "16x16",
        type: "image/png",
      },
      {
        url: "/brand/burhan-icon-32.png?v=b13",
        sizes: "32x32",
        type: "image/png",
      },
      {
        url: "/brand/burhan-icon-48.png?v=b13",
        sizes: "48x48",
        type: "image/png",
      },
    ],
    apple: [
      {
        url: "/brand/burhan-icon-180.png?v=b13",
        sizes: "180x180",
        type: "image/png",
      },
    ],
    shortcut: "/favicon.ico?v=b13",
  },
  metadataBase: new URL("https://burhan-app-jade.vercel.app"),
  title: {
    default: "بُرهان | منصة تقييم المهارات العملية",
    template: "%s | بُرهان",
  },
  description:
    "منصة متعددة المسارات لمحاكاة مهام العمل وتوثيق المخرجات والقرارات والتعديلات في تقارير أدلة. للأفراد والمتعلمين، مع أدوات شركات قيد التطوير.",
  openGraph: {
    title: "بُرهان | BURHAN — Practical Skills Assessment Platform",
    description:
      "مهاراتك تُثبتها أعمالك. محاكاة عملية في مجالات متعددة وتقارير أدلة قابلة للمراجعة؛ أدوات الشركات قيد التطوير.",
    siteName: "بُرهان | BURHAN",
    locale: "ar_SA",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "بُرهان | منصة تقييم المهارات العملية",
    description:
      "محاكاة مهام العمل في مجالات متعددة، مع توثيق القرارات والمخرجات وتقارير الأدلة.",
  },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link
          rel="preload"
          href="/fonts/NotoSansArabic-Variable.woff"
          as="font"
          type="font/woff"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <AuthProvider>
          <LocalActivityProvider>
            <a className="skip-link" href="#main">
              انتقل إلى المحتوى
            </a>
            <SiteHeader />
            {children}
            <footer className="site-footer page-width">
              <p>بُرهان · فريق سَمْت | SAMT</p>
              <div className="footer-links">
                <Link href="/about">من نحن</Link>
                <Link href="/help">المساعدة</Link>
                <Link href="/faq">الأسئلة الشائعة</Link>
              </div>
              <p>
                بيانات اصطناعية · حفظ سحابي اختياري · المراجعة النهائية للبشر
              </p>
            </footer>
          </LocalActivityProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
