import { ProjectWorkspace } from "@/components/project-task/workspace";
export const metadata = {
  title: "محاكاة إدارة المشاريع — إطلاق منصة فعاليات | بُرهان",
  description:
    "مخطط مشروع تفاعلي بجدول وموارد وميزانية ومخاطر، ثم أزمة وخطة معدلة وتقرير أدلة.",
};
export default function Page() {
  return <ProjectWorkspace />;
}
