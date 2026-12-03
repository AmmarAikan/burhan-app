import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "@fontsource/ibm-plex-sans-arabic/700.css";
import "./globals.css";
import { LocalActivityProvider } from "@/components/assessment/local-activity";
import { AuthProvider } from "@/components/account/auth-provider";
import { AccountMenu } from "@/components/account/account-menu";
export const metadata: Metadata = {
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
      <body>
        <AuthProvider>
          <LocalActivityProvider>
            <a className="skip-link" href="#main">
              انتقل إلى المحتوى
            </a>
            <header className="site-header">
              <div className="page-width header-inner">
                <Link href="/" className="brand" aria-label="بُرهان — الرئيسية">
                  <span className="brand-mark" aria-hidden>
                    ب
                  </span>
                  <span className="brand-name">
                    بُرهان <small>BURHAN</small>
                  </span>
                </Link>
                <nav aria-label="التنقل الرئيسي">
                  <Link href="/tracks">المسارات</Link>
                  <Link href="/simulation">المحاكاة</Link>
                  <Link href="/review/sample">تقرير تجريبي</Link>
                  <Link href="/demo">الفيديو</Link>
                  <AccountMenu />
                </nav>
                <Link className="header-caption" href="/future">
                  مستقبل بُرهان
                </Link>
              </div>
            </header>
            {children}
            <footer className="site-footer page-width">
              <p>بُرهان · فريق سَمْت | SAMT</p>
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
