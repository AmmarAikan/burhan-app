import { scenarioRows } from "@/lib/data-task/task";
import styles from "./data.module.css";
export function SourceTable({
  revised = false,
  download = false,
}: {
  revised?: boolean;
  download?: boolean;
}) {
  const rows = scenarioRows(revised);
  const csv =
    "\uFEFF" +
    [
      "المنطقة,الطلبات,المرتجعات",
      ...rows.map((r) => [r.name, r.orders, r.returns].join(",")),
    ].join("\r\n");
  return (
    <div className={styles.source}>
      <table>
        <caption>
          {revised ? "مصدر البيانات المصحح" : "مصدر البيانات الأولي"} · فترة
          تشغيل واحدة
        </caption>
        <thead>
          <tr>
            <th scope="col">المنطقة</th>
            <th scope="col">الطلبات</th>
            <th scope="col">المرتجعات</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <th scope="row">{r.name}</th>
              <td>{r.orders}</td>
              <td>{r.returns}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {download && (
        <a
          className="button"
          href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)}
          download={
            revised
              ? "burhan-operations-revised.csv"
              : "burhan-operations-initial.csv"
          }
        >
          تنزيل مصدر البيانات CSV
        </a>
      )}
    </div>
  );
}
