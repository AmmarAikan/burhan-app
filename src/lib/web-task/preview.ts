import {
  type Artifact,
  type ObjectiveCheck,
  artifactSchema,
} from "../assessment/attempt";
import { webTask } from "./task";

export const previewSandbox = "allow-same-origin";
export const previewPolicy =
  "default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src 'none'; font-src 'none'; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'; frame-src 'none'";
const tags = new Set(
  "form h1 h2 h3 p span div section fieldset legend label input button small strong em br ul ol li".split(
    " ",
  ),
);
const attributes = new Set(
  "id class for name type placeholder required minlength maxlength autocomplete aria-describedby aria-label aria-live".split(
    " ",
  ),
);
const properties = new Set(
  "color background background-color display box-sizing width min-width max-width height min-height max-height margin margin-top margin-bottom margin-left margin-right margin-inline margin-inline-start margin-inline-end margin-block margin-block-start margin-block-end padding padding-top padding-bottom padding-left padding-right padding-inline padding-block border border-color border-width border-style border-radius outline outline-color outline-width outline-style outline-offset font font-family font-size font-weight line-height text-align text-decoration direction gap row-gap column-gap flex flex-direction flex-wrap align-items justify-content grid-template-columns grid-column overflow-wrap word-break box-shadow".split(
    " ",
  ),
);

export function buildPreview(artifact: Artifact) {
  artifactSchema.parse(artifact);
  const warnings: string[] = [];
  const template = document.createElement("template");
  // Template contents stay inert: untrusted resource elements are never mounted.
  template.innerHTML = artifact.files.html ?? "";
  const container = document.createElement("div");
  let count = 0;
  function copy(source: Node, target: Node, depth: number) {
    if (++count > 250 || depth > 24) {
      warnings.push("تجاوزت البنية حد 250 عقدة أو عمق 24.");
      return;
    }
    if (source.nodeType === Node.TEXT_NODE) {
      target.appendChild(document.createTextNode(source.textContent ?? ""));
      return;
    }
    if (!(source instanceof HTMLElement)) return;
    const tag = source.tagName.toLowerCase();
    if (!tags.has(tag)) {
      warnings.push(`العنصر ${tag} غير مدعوم وحُذف من المعاينة.`);
      return;
    }
    const element = document.createElement(tag);
    for (const attr of source.attributes) {
      if (
        attributes.has(attr.name) &&
        attr.value.length <= 240 &&
        (attr.name !== "type" ||
          ["text", "email", "tel", "submit", "button"].includes(attr.value)) &&
        (attr.name !== "id" || /^[a-zA-Z][\w-]{0,59}$/.test(attr.value))
      )
        element.setAttribute(attr.name, attr.value);
      else warnings.push(`الخاصية ${attr.name} غير مدعومة وحُذفت.`);
    }
    target.appendChild(element);
    for (const child of source.childNodes) copy(child, element, depth + 1);
  }
  for (const child of template.content.childNodes) copy(child, container, 0);

  const sheet = new CSSStyleSheet();
  // Constructed stylesheets do not fetch @import rules; reject them explicitly too.
  if (/@import|@font-face|url\s*\(|\\|<|>/i.test(artifact.files.css ?? ""))
    warnings.push("CSS يتضمن موارد أو صياغات خارج النطاق المدعوم.");
  sheet.replaceSync(artifact.files.css ?? "");
  let ruleCount = 0;
  function serialize(rules: CSSRuleList): string {
    return Array.from(rules)
      .map((rule) => {
        if (++ruleCount > 100) {
          warnings.push("تجاوز CSS حد 100 قاعدة.");
          return "";
        }
        if (
          rule instanceof CSSMediaRule &&
          /^\((min|max)-width:\s*\d{2,4}px\)$/.test(rule.conditionText)
        )
          return `@media ${rule.conditionText}{${serialize(rule.cssRules)}}`;
        if (
          !(rule instanceof CSSStyleRule) ||
          rule.selectorText.length > 240 ||
          /[<>\\@]/.test(rule.selectorText)
        ) {
          warnings.push("قاعدة CSS غير مدعومة وحُذفت.");
          return "";
        }
        // Read canonical declaration names, preserving shorthands such as
        // background and font instead of treating their implicit longhands as input.
        const declarations = Array.from(
          rule.style.cssText.matchAll(/(?:^|;)\s*([\w-]+)\s*:/g),
          (match) => match[1],
        )
          .map((property) => {
            const value = rule.style.getPropertyValue(property);
            if (
              !properties.has(property) ||
              /url\s*\(|[<>\\@]/i.test(value) ||
              value.length > 300
            ) {
              warnings.push(`خاصية CSS ${property} غير مدعومة وحُذفت.`);
              return "";
            }
            return `${property}:${value}${rule.style.getPropertyPriority(property) ? " !important" : ""};`;
          })
          .join("");
        return `${rule.selectorText}{${declarations}}`;
      })
      .join("\n");
  }
  const css = serialize(sheet.cssRules);
  return {
    warnings: [...new Set(warnings)],
    srcDoc: `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${previewPolicy}"><meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width, initial-scale=1"><title>معاينة نموذج التسجيل</title><style>body{margin:16px;font:16px Arial,sans-serif;}\n${css}</style></head><body>${container.innerHTML}</body></html>`,
  };
}

function visible(
  element: Element | null,
  view: Window,
): element is HTMLElement {
  if (
    !element ||
    (!element.textContent?.trim() &&
      !["INPUT", "BUTTON"].includes(element.tagName))
  )
    return false;
  const rect = element.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return false;
  for (
    let current: Element | null = element;
    current;
    current = current.parentElement
  ) {
    const style = view.getComputedStyle(current);
    if (
      style.display === "none" ||
      style.visibility !== "visible" ||
      Number(style.opacity) < 0.1
    )
      return false;
  }
  return true;
}

function inspect(doc: Document, view: Window, revised: boolean) {
  const form = doc.querySelector("form#registration");
  const input = (id: string) =>
    form?.querySelector<HTMLInputElement>(`input#${id}`) ?? null;
  const named = (id: string) => {
    const field = input(id),
      label = doc.querySelector(`label[for="${id}"]`);
    return Boolean(
      field?.name.trim() &&
      visible(field, view) &&
      visible(label, view) &&
      form?.contains(label),
    );
  };
  const hints = (id: string) => {
    const field = input(id);
    return Boolean(
      field
        ?.getAttribute("aria-describedby")
        ?.split(/\s+/)
        .some((reference) => visible(doc.getElementById(reference), view)),
    );
  };
  const name = input("full-name"),
    email = input("email"),
    phone = input("phone");
  let nameValid = false,
    emailValid = false;
  if (name) {
    name.value = "";
    nameValid = !name.checkValidity();
  }
  if (email) {
    email.value = "";
    const missing = !email.checkValidity();
    email.value = "invalid-address";
    const invalid = !email.checkValidity();
    email.value = "person@example.test";
    emailValid = missing && invalid && email.checkValidity();
    email.value = "";
  }
  const ids = Array.from(doc.querySelectorAll("[id]")).map((e) => e.id);
  const button = form?.querySelector("button[type=submit]") ?? null;
  const fields = [name, email, ...(revised ? [phone] : []), button];
  const inside = fields.every((field) => {
    if (!visible(field, view)) return false;
    const r = field.getBoundingClientRect();
    return r.left >= 0 && r.right <= view.innerWidth + 1 && r.width >= 100;
  });
  const boxes = fields
    .filter((e): e is HTMLElement => Boolean(e))
    .map((e) => e.getBoundingClientRect());
  const noOverlap = boxes.every((a, i) =>
    boxes.every(
      (b, j) =>
        i === j ||
        a.right <= b.left ||
        b.right <= a.left ||
        a.bottom <= b.top ||
        b.bottom <= a.top,
    ),
  );
  const formRect = form?.getBoundingClientRect();
  return {
    form:
      doc.querySelectorAll("form").length === 1 &&
      Boolean(form) &&
      ids.length === new Set(ids).size,
    name:
      named("full-name") &&
      name?.type === "text" &&
      name.required &&
      name.minLength >= 2 &&
      nameValid,
    email:
      named("email") && email?.type === "email" && email.required && emailValid,
    messages: hints("full-name") && hints("email"),
    submit: visible(button, view),
    layout:
      inside &&
      noOverlap &&
      Boolean(
        formRect &&
        formRect.left >= 0 &&
        formRect.right <= view.innerWidth + 1 &&
        (view.innerWidth < 600 || formRect.width <= 600),
      ) &&
      doc.documentElement.scrollWidth <= view.innerWidth + 1,
    phone:
      named("phone") &&
      phone?.type === "tel" &&
      !phone.required &&
      hints("phone") &&
      phone.checkValidity(),
    touch:
      fields.every(
        (f) => visible(f, view) && f.getBoundingClientRect().height >= 44,
      ) && noOverlap,
  };
}

export async function runWebChecks(
  artifact: Artifact,
  revised: boolean,
): Promise<ObjectiveCheck[]> {
  const compiled = buildPreview(artifact);
  async function atWidth(width: number) {
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", previewSandbox);
    frame.setAttribute("aria-hidden", "true");
    frame.setAttribute("title", "فحص تخطيط معزول");
    frame.tabIndex = -1;
    frame.style.cssText = `position:fixed;left:-20000px;top:0;width:${width}px;height:1000px;border:0;pointer-events:none;`;
    try {
      await new Promise<void>((resolve, reject) => {
        const timeout = window.setTimeout(
          () => reject(new Error("انتهت مهلة المعاينة.")),
          4000,
        );
        frame.onload = () => {
          clearTimeout(timeout);
          resolve();
        };
        frame.srcdoc = compiled.srcDoc;
        document.body.appendChild(frame);
      });
      if (!frame.contentDocument || !frame.contentWindow)
        throw new Error("تعذّر قراءة التخطيط المعزول.");
      return inspect(frame.contentDocument, frame.contentWindow, revised);
    } finally {
      frame.remove();
    }
  }
  const mobile = await atWidth(360),
    desktop = await atWidth(960);
  const outcomes: Record<string, boolean> = {
    "safe-source": compiled.warnings.length === 0,
    form: mobile.form && desktop.form,
    name: mobile.name && desktop.name,
    email: mobile.email && desktop.email,
    messages: mobile.messages && desktop.messages,
    submit: mobile.submit && desktop.submit,
    layout: mobile.layout && desktop.layout,
    phone: mobile.phone && desktop.phone,
    touch: mobile.touch,
  };
  return webTask.evaluationRules
    .filter((r) => revised || !("revisedOnly" in r))
    .map((rule) => ({
      id: rule.id,
      label: rule.label,
      passed: outcomes[rule.id],
      detail:
        rule.id === "safe-source" && compiled.warnings.length
          ? compiled.warnings.slice(0, 3).join(" ").slice(0, 500)
          : outcomes[rule.id]
            ? "اجتاز الفحص في المتصفح ضمن الشروط المعلنة."
            : "لم يستوفِ الشرط المعلن؛ راجع المتطلبات والمخرج في المعاينة.",
    }));
}
