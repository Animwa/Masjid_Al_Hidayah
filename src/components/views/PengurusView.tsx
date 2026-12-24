import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { PengurusItem } from '../../types';
import { makeUniqueKey } from '../../utils/format';

interface PengurusViewProps {
  pengurus: PengurusItem[];
  isAdmin: boolean;
  onAdd: () => void;
  onDelete: (id: string) => void;
}

export const PengurusView: React.FC<PengurusViewProps> = ({
  pengurus,
  isAdmin,
  onAdd,
  onDelete,
}) => {
  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[var(--color-line)]">
        <div>
          <h2 className="text-xl font-bold text-[var(--color-heading)] tracking-tight">
            Susunan Pengurus
          </h2>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Struktur kepengurusan aktif Masjid Al Hidayah ({pengurus.length} orang).
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 text-[var(--color-gold)]" />
            <span>Tambah Pengurus</span>
          </button>
        )}
      </div>

      <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[var(--color-thead)] border-b border-[var(--color-thead-border)] text-xs font-bold text-[var(--color-heading)]">
              <tr>
                <th className="px-4 py-3 text-center w-12">No</th>
                <th className="px-5 py-3">Nama</th>
                <th className="px-5 py-3">Jabatan</th>
                <th className="px-5 py-3">No. HP</th>
                <th className="px-5 py-3">Status</th>
                {isAdmin && <th className="px-5 py-3 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-line)]/80">
              {pengurus.length === 0 ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 6 : 5}
                    className="px-5 py-10 text-center text-sm text-[var(--color-ink-muted)]"
                  >
                    Belum ada data pengurus.
                  </td>
                </tr>
              ) : (
                pengurus.map((item, idx) => {
                  const isAktif = (item.Status || 'Aktif').toLowerCase() === 'aktif';
                  return (
                    <tr
                      key={makeUniqueKey('pgr', item.ID, idx, item.Nama || 'pengurus')}
                      className="hover:bg-[var(--color-row-hover)] transition-colors duration-150"
                    >
                      <td className="px-4 py-3 text-center text-xs font-mono tabular-nums text-[var(--color-ink-muted)]">
                        {idx + 1}
                      </td>
                      <td className="px-5 py-3 font-semibold text-[var(--color-ink)]">
                        {item.Nama || '-'}
                      </td>
                      <td className="px-5 py-3 font-medium text-[var(--color-teal)]">
                        {item.Jabatan || '-'}
                      </td>
                      <td className="px-5 py-3 font-mono tabular-nums text-[var(--color-ink-secondary)] whitespace-nowrap">
                        {item.NoHP || '-'}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`text-xs font-bold ${
                            isAktif
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {item.Status || 'Aktif'}
                        </span>
                      </td>
                      {isAdmin && (
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => onDelete(item.ID)}
                            aria-label={`Hapus ${item.Nama}`}
                            className="inline-flex items-center justify-center p-1.5 text-rose-600 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/60 rounded-lg transition-colors duration-150"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
