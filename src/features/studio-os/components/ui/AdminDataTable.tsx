import React from 'react';

export interface AdminTableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  align?: 'left' | 'right';
}

interface AdminDataTableProps<T> {
  rows: T[];
  columns: AdminTableColumn<T>[];
  keyExtractor: (row: T) => string;
  renderMobileCard: (row: T) => React.ReactNode;
  emptyState?: React.ReactNode;
}

export function AdminDataTable<T>({
  rows,
  columns,
  keyExtractor,
  renderMobileCard,
  emptyState,
}: AdminDataTableProps<T>) {
  if (rows.length === 0 && emptyState) {
    return <>{emptyState}</>;
  }

  return (
    <>
      {/* Desktop Table */}
      <div className="hidden md:block studio-os-card overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E2E8E5] bg-[#F6F7F5]/70">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3 text-xs font-semibold uppercase tracking-[0.06em] text-[#64748B] ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  }`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8E5]">
            {rows.map((row) => (
              <tr key={keyExtractor(row)} className="hover:bg-[#F6F7F5]/50 transition-colors">
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-3.5 text-sm text-[#172421] ${
                      col.align === 'right' ? 'text-right' : 'text-left'
                    }`}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Card List */}
      <div className="md:hidden space-y-2.5">
        {rows.map((row) => (
          <div key={keyExtractor(row)}>{renderMobileCard(row)}</div>
        ))}
      </div>
    </>
  );
}
