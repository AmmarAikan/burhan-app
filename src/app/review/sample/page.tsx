import { EvidenceReport } from "@/components/evidence-report";
import { sampleReport } from "@/lib/report";
export const metadata = { title: "تقرير تجريبي ثابت" };
export default function SamplePage() {
  return (
    <main id="main" className="page-width report-page">
      <EvidenceReport report={sampleReport} reviewer sample />
    </main>
  );
}
