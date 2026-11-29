import { Dashboard } from "@/components/account/dashboard";
export const metadata = {
  title: "حسابي ومحاولاتي",
  description:
    "إدارة الحساب والمحاولات الخاصة، مع حفظ سحابي اختياري ووضع زائر.",
};
export default function DashboardPage() {
  return <Dashboard />;
}
