export const dataRationale =
  "اعتمدت معدل المرتجعات للمقارنة بين المناطق مع مراعاة اختلاف أحجام الطلبات وحدود فترة القياس.";
export function analysisFiles(revised = false) {
  return {
    northNet: revised ? "108" : "114",
    northRate: revised ? "10" : "5",
    centralNet: "182",
    centralRate: "9",
    southNet: "76",
    southRate: "5",
    weightedRate: revised ? "8.5" : "7",
    priority: revised ? "north" : "central",
    recommendation: revised
      ? "أوصي بمراجعة أسباب مرتجعات الشمال أولًا بعد تصحيح السجل، وفحص أنواع المنتجات قبل اتخاذ إجراء تشغيلي."
      : "أوصي بمراجعة أسباب مرتجعات الوسط أولًا، مع مقارنة أنواع المنتجات ومراحل الشحن قبل اتخاذ إجراء تشغيلي.",
    limitations:
      "البيانات تخص فترة واحدة ولا توضح سبب المرتجعات؛ أحتاج إلى تصنيف المنتجات وأسباب الإرجاع وفترات مقارنة إضافية.",
  };
}
