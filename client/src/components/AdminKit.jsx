import { cn } from '../lib/utils';

// FEAT-071: shared admin building blocks. Tiles wrap instead of a fixed
// grid so one wide money tile never forces a column; tables scroll
// sideways inside their card on phones instead of squashing columns.
export function KpiRow({ children }) {
  return <dl className="m-0 mb-5 flex flex-wrap gap-3">{children}</dl>;
}

export function Kpi({ label, value, highlight = false }) {
  return (
    <div className={cn('flex min-w-[150px] flex-1 flex-col-reverse gap-1 rounded-[20px] p-4', highlight ? 'basis-full bg-ink text-on-ink sm:basis-[300px]' : 'bg-surface')}>
      <dt className={cn('text-[13px]', highlight ? 'text-on-ink-muted' : 'text-muted')}>{label}</dt>
      <dd className={cn('m-0 font-display font-extrabold leading-none tabular-nums', highlight ? 'text-[36px] text-lime' : 'text-[30px]')}>{value}</dd>
    </div>
  );
}

// columns: [{ key, label, render?(row), align? }]
export function DataTable({ columns, rows, rowKey = 'id', caption }) {
  return (
    <div className="mb-5 overflow-x-auto rounded-[20px] bg-surface">
      <table className="w-full min-w-[640px] border-collapse text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className={cn('border-b border-line px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.06em] text-muted', c.align === 'right' && 'text-right')}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[rowKey]} className="border-b border-line last:border-b-0">
              {columns.map((c) => (
                <td key={c.key} className={cn('px-4 py-3 align-middle', c.align === 'right' && 'text-right tabular-nums')}>
                  {c.render ? c.render(row) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
