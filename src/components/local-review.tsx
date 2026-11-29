"use client";
import Link from "next/link";
import { useSession } from "@/lib/session-store";
import { EvidenceReport } from "./evidence-report";

export function LocalReview() {
  const { session } = useSession();
  if (
    session.step !== "report" ||
    !session.first ||
    !session.second ||
    !session.question ||
    !session.completedAt
  )
    return (
      <main id="main" className="page-width empty-review">
        <h1>لم تكتمل محاكاة في هذا المتصفح بعد.</h1>
        <p>
          منظور المراجع يعرض تقريرك المحلي بعد إتمام الرحلة. يمكنك أيضًا فتح
          المثال الثابت ببيانات تجريبية.
        </p>
        <div className="empty-actions">
          <Link href="/simulation/classic" className="button primary">
            انتقل إلى المحاكاة
          </Link>
          <Link href="/review/sample" className="button">
            تقرير تجريبي ثابت
          </Link>
        </div>
      </main>
    );
  return (
    <main id="main" className="page-width report-page">
      <EvidenceReport
        report={{
          first: session.first,
          second: session.second,
          question: session.question,
          answer: session.answer,
          completedAt: session.completedAt,
        }}
        reviewer
      />
    </main>
  );
}
