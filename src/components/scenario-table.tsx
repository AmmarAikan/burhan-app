import { CHANNELS, number } from "@/lib/scenario";

export function ScenarioTable() {
  return (
    <div
      className="table-scroll"
      role="region"
      aria-label="البيانات التاريخية للقنوات"
      tabIndex={0}
    >
      <table className="data-table">
        <caption>الحملة السابقة — بيانات اصطناعية</caption>
        <thead>
          <tr>
            <th scope="col">القناة</th>
            <th scope="col">الإنفاق ($)</th>
            <th scope="col">المشتريات</th>
            <th scope="col">تكلفة الشراء ($)</th>
          </tr>
        </thead>
        <tbody>
          {CHANNELS.map((channel) => (
            <tr key={channel.id}>
              <th scope="row">
                <span
                  className="channel-dot"
                  style={{ background: channel.color }}
                />
                {channel.name}
              </th>
              <td>{number(channel.spend)}</td>
              <td>{number(channel.purchases)}</td>
              <td>{number(channel.cpa)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
