import { SocWorkspace } from "@/components/soc-task/soc-workspace";
export const metadata = {
  title: "مهمة تحقيق SOC L1",
  description:
    "محاكاة عربية لتحليل تنبيهات وسجلات اصطناعية، ومراجعة القرار بعد مستجد، مع تقرير أدلة وحفظ اختياري.",
};
export default function SocTriagePage() {
  return <SocWorkspace />;
}
