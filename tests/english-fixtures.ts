export function emailFiles(revised = false) {
  return {
    subject: "Update on your delayed order RW-2048",
    greeting: "Dear Alex,",
    body: revised
      ? "Thank you for your patience. I am sorry that order RW-2048 will not reach you by the previous estimate. The carrier now estimates delivery on December 7, 2026. You can wait for the shipment or request a full refund. Please reply to this email with your preferred option. This is an estimate rather than a guaranteed arrival date."
      : "Thank you for contacting us about order RW-2048. I am sorry for the inconvenience caused by the delay. Your parcel is in transit and has been delayed at the sorting hub. Delivery is currently estimated for December 3, 2026. Please reply to this email if you need an update. The estimated date is not a guarantee.",
    closing: "Kind regards,\nRiwaq Home Customer Service",
    orderId: "RW-2048",
    deliveryDate: revised ? "2026-12-07" : "2026-12-03",
    resolution: revised ? "wait-or-refund" : "delivery-update",
    options: revised ? '["refund","wait"]' : "[]",
  };
}
export const emailRationale =
  "أوضحت المعلومات المتاحة دون ضمان غير مصرح به، وربطت الإجراء بحالة الطلب وسياسة الشركة.";
