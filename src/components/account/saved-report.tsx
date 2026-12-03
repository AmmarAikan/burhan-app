"use client";
import { ProjectReport } from "../project-task/report";
import { projectAttemptSchema } from "@/lib/project-task/task";
import { UiuxReport } from "../uiux-task/report";
import { uiuxAttemptSchema } from "@/lib/uiux-task/task";
import { WebReport } from "../web-task/web-report";
import { FourReport } from "../english-four/report";
import { fourAttemptSchema } from "@/lib/english-four/task";
import { SocReport } from "../soc-task/soc-report";
import { socAttemptSchema } from "@/lib/soc-task/task";
import { EnglishReport } from "../english-task/english-report";
import { DataReport } from "../data-task/data-report";
import { AdaptiveReport } from "../adaptive/adaptive-report";
import { EvidenceReport } from "../evidence-report";
import { ReportDownload } from "../assessment/evidence-parts";
import { cloudReport, recordSchema, type CloudRecord } from "@/lib/cloud/codec";
import { webAttemptSchema } from "@/lib/web-task/task";
import { englishAttemptSchema } from "@/lib/english-task/task";
import { dataAttemptSchema } from "@/lib/data-task/task";
import { attemptSchema } from "@/lib/adaptive/attempt";
import { sessionSchema } from "@/lib/session";
import { completedReport } from "@/lib/report";
import base from "../web-task/workspace.module.css";
export function SavedReport({ record }: { record: CloudRecord }) {
  const r = recordSchema.parse(record),
    p = JSON.parse(r.payloadJson),
    classic =
      r.kind === "marketing-classic"
        ? completedReport(sessionSchema.parse(p))
        : null;
  return (
    <section className={base.page} aria-label="تقرير المحاولة المحفوظة">
      <p className={base.notice}>
        هذه نسخة خاصة محفوظة للحساب. التخزين السحابي لا يثبت أصالة العمل أو
        الكفاءة المهنية، ولا يشارك التقرير مع شركة.
      </p>
      <ReportDownload
        report={cloudReport(r)}
        filename={"burhan-account-" + r.id + ".json"}
      />
      {r.kind === "project" ? (
        <ProjectReport attempt={projectAttemptSchema.parse(p)} />
      ) : r.kind === "uiux" ? (
        <UiuxReport attempt={uiuxAttemptSchema.parse(p)} />
      ) : r.kind === "english-four-skills" ? (
        <FourReport attempt={fourAttemptSchema.parse(p)} cloudCopy />
      ) : r.kind === "soc" ? (
        <SocReport attempt={socAttemptSchema.parse(p)} />
      ) : r.kind === "web" ? (
        <WebReport attempt={webAttemptSchema.parse(p)} />
      ) : r.kind === "english" ? (
        <EnglishReport attempt={englishAttemptSchema.parse(p)} />
      ) : r.kind === "data" ? (
        <DataReport attempt={dataAttemptSchema.parse(p)} />
      ) : r.kind === "marketing-adaptive" ? (
        <>
          <AdaptiveReport attempt={attemptSchema.parse(p)} />
          {!attemptSchema.parse(p).second && (
            <p>
              لم تصل هذه المحاولة إلى مرحلتي الخطة والتعديل بعد؛ المخرجات
              الحالية محفوظة ويمكن استكمالها.
            </p>
          )}
        </>
      ) : classic ? (
        <EvidenceReport report={classic} />
      ) : (
        <p>
          المحاولة الكلاسيكية غير مكتملة؛ يمكن استكمالها من النسخة المحفوظة.
        </p>
      )}
    </section>
  );
}
