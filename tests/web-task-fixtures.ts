export const solutionHtml = (revised = false) => `<form id="registration">
  <h2>التسجيل في ملتقى رواق</h2>
  <label for="full-name">الاسم الكامل</label>
  <input id="full-name" name="fullName" type="text" required minlength="2" aria-describedby="name-help">
  <p id="name-help">الاسم مطلوب، ويجب ألا يقل عن حرفين.</p>
  <label for="email">البريد الإلكتروني</label>
  <input id="email" name="email" type="email" required aria-describedby="email-help">
  <p id="email-help">أدخل بريدًا إلكترونيًا صحيحًا؛ هذا الحقل مطلوب.</p>
  ${
    revised
      ? `<label for="phone">رقم الهاتف (اختياري)</label>
  <input id="phone" name="phone" type="tel" aria-describedby="phone-help">
  <p id="phone-help">يمكنك ترك رقم الهاتف فارغًا.</p>`
      : ""
  }
  <button type="submit">سجّل الآن</button>
</form>`;
export const solutionCss = (revised = false) => `* { box-sizing: border-box; }
body { background: #f7f8fa; color: #182b37; }
form { width: 100%; max-width: 560px; margin: 0 auto; padding: 20px; background: white; display: grid; gap: 12px; }
h2, p { margin: 0; }
input, button { width: 100%; min-height: 40px; padding: 8px; font-size: 16px; border: 1px solid #60717d; border-radius: 6px; }
button { background: #196b59; color: white; }
input:focus, button:focus { outline: 2px solid #196b59; outline-offset: 2px; }
@media (max-width: 600px) { input, button { min-height: ${revised ? 44 : 40}px; } }`;
