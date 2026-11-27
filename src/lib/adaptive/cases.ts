import { z } from "zod";
import { CHANNELS, type Allocation, type ChannelId } from "../scenario";

export const caseIds = ["riwaq", "madar", "siraj"] as const;
export const caseKeySchema = z
  .object({ caseId: z.enum(caseIds), version: z.literal(1) })
  .strict();
export type CaseKey = z.infer<typeof caseKeySchema>;
export const channelIds = ["search", "social", "email"] as const;
export const campaignChannels = CHANNELS.map(({ id, name }) => ({ id, name }));

type CampaignCase = {
  name: string;
  title: string;
  brief: string;
  conversion: string;
  initial: { budget: number; caps: Allocation };
  history: Record<ChannelId, { spend: number; conversions: number }>;
};

export const cases: Record<CaseKey["caseId"], CampaignCase> = {
  riwaq: {
    name: "رِواق",
    title: "إطلاق متجر",
    brief:
      "أعد خطة إطلاق متجر رِواق مستفيدًا من نتائج الحملة السابقة للوصول إلى مشترين جدد.",
    conversion: "مشتريات",
    initial: { budget: 1000, caps: { search: 500, social: 500, email: 250 } },
    history: {
      search: { spend: 400, conversions: 8 },
      social: { spend: 400, conversions: 5 },
      email: { spend: 200, conversions: 10 },
    },
  },
  madar: {
    name: "مدار",
    title: "حملة اشتراكات",
    brief:
      "أعد حملة اشتراكات لخدمة مدار. استخدم الحملة السابقة لاختيار مؤشرات تستطيع مراجعتها بعد الإطلاق.",
    conversion: "اشتراكات",
    initial: { budget: 1200, caps: { search: 300, social: 600, email: 600 } },
    history: {
      search: { spend: 240, conversions: 12 },
      social: { spend: 480, conversions: 8 },
      email: { spend: 240, conversions: 6 },
    },
  },
  siraj: {
    name: "سِراج",
    title: "متابعات سلة",
    brief:
      "خطط لحملة تستهدف إكمال المشتريات لدى عملاء سِراج الذين تركوا منتجات في سلالهم.",
    conversion: "مشتريات",
    initial: { budget: 1400, caps: { search: 700, social: 350, email: 700 } },
    history: {
      search: { spend: 480, conversions: 12 },
      social: { spend: 240, conversions: 12 },
      email: { spend: 480, conversions: 8 },
    },
  },
};

export const changeSchema = z
  .object({
    budget: z.number().int().positive(),
    channel: z.enum(channelIds),
    cap: z.number().int().nonnegative(),
    message: z.string().min(1).max(400),
  })
  .strict();
export type CaseChange = z.infer<typeof changeSchema>;

export function revisedLimits(campaign: CampaignCase, change: CaseChange) {
  return {
    budget: change.budget,
    caps: { ...campaign.initial.caps, [change.channel]: change.cap },
  };
}

export const evidenceLabels = {
  spend: "الإنفاق السابق",
  conversions: "التحويلات السابقة",
  cpa: "تكلفة التحويل السابقة",
} as const;
export type EvidenceColumn = keyof typeof evidenceLabels;
export function evidenceValue(
  campaign: CampaignCase,
  channel: ChannelId,
  column: EvidenceColumn,
) {
  const history = campaign.history[channel];
  if (column === "cpa")
    return Math.round((history.spend / history.conversions) * 100) / 100;
  return history[column];
}
