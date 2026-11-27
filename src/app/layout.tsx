import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "@fontsource/ibm-plex-sans-arabic/700.css";
import "./globals.css";
export const metadata: Metadata = {
  title: { default: "بُرهان | قرارات تتحول إلى أدلة", template: "%s | بُرهان" },
  description:
    "محاكاة مهنية عربية تجريبية لعرض قرارات التسويق الرقمي وأدلتها، مع مراجعة بشرية.",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body>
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
              <Link href="/simulation">المحاكاة</Link>
              <Link href="/review/sample">تقرير تجريبي</Link>
            </nav>
            <span className="header-caption">مساحةٌ للأداء</span>
          </div>
        </header>
        {children}
        <footer className="site-footer page-width">
          <p>بُرهان · فريق سَمْت | SAMT</p>
          <p>نموذج شراع 2026 · بيانات اصطناعية · المراجعة النهائية للبشر</p>
        </footer>
      </body>
    </html>
  );
}
