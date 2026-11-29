import { DataWorkspace } from "@/components/data-task/data-workspace";
export const metadata = {
  title: "مهمة تحليل الطلبات والمرتجعات",
  description:
    "حلّل بيانات العمليات، وتعامل مع تصحيح السجلات، وراجع نسختَي التحليل في تقرير أدلة محلي.",
};
export default function DataTaskPage() {
  return <DataWorkspace />;
}
