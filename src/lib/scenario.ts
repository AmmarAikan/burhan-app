export const CHANNELS = [
  {
    id: "search",
    name: "إعلانات البحث",
    shortName: "البحث",
    spend: 400,
    purchases: 8,
    cpa: 50,
    initialCap: 500,
    revisedCap: 500,
    color: "#5074bb",
  },
  {
    id: "social",
    name: "التواصل الاجتماعي",
    shortName: "التواصل",
    spend: 400,
    purchases: 5,
    cpa: 80,
    initialCap: 500,
    revisedCap: 500,
    color: "#bd8d43",
  },
  {
    id: "email",
    name: "البريد الإلكتروني",
    shortName: "البريد",
    spend: 200,
    purchases: 10,
    cpa: 20,
    initialCap: 250,
    revisedCap: 100,
    color: "#257c6d",
  },
] as const;
export type ChannelId = (typeof CHANNELS)[number]["id"];
export type Allocation = Record<ChannelId, number>;
export type Phase = "initial" | "revised";
export const SCENARIO = {
  id: "riwaq-marketing-v1",
  company: "رِواق للتجارة",
  role: "أخصائي تسويق رقمي",
  initialBudget: 1000,
  revisedBudget: 700,
  event:
    "تقلصت الميزانية إلى 700 دولار، ولا يمكن إنفاق أكثر من 100 دولار على البريد الإلكتروني بسبب محدودية الجمهور. عدّل الخطة واشرح قرارك.",
  trust: "تقرير أداء في محاكاة تجريبية غير مراقبة",
} as const;
export function total(allocation: Allocation) {
  return CHANNELS.reduce((sum, channel) => sum + allocation[channel.id], 0);
}
export function changes(first: Allocation, second: Allocation): Allocation {
  return {
    search: second.search - first.search,
    social: second.social - first.social,
    email: second.email - first.email,
  };
}
export const number = (value: number) =>
  new Intl.NumberFormat("en-US").format(value);
export const money = (value: number) => `${number(value)} $`;
