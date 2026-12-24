import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { InventarisItem } from '../../types';
import { makeUniqueKey, normalizeDateStr } from '../../utils/format';

interface InventarisViewProps {
  inventaris: InventarisItem[];
  isAdmin: boolean;
  onAdd: () => void;
  onDelete: (id: string) => void;
}

export const InventarisView: React.FC<InventarisViewProps> = ({
  inventaris,
  isAdmin,
  onAdd,
  onDelete,
}) => {
  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[var(--color-line)]">
        <div>
          <h2 className="text-xl font-bold text-[var(--color-heading)] tracking-tight">
            Inventaris Alat &amp; Barang
          </h2>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Aset dan peralatan operasional Masjid Al Hidayah ({inventaris.length} item).
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 text-[var(--color-gold)]" />
            <span>Tambah Barang</span>
          </button>
        )}
      </div>

      <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[var(--color-thead)] border-b border-[var(--color-thead-border)] text-xs font-bold text-[var(--color-heading)]">
              <tr>
                <th className="px-4 py-3 text-center w-12">No</th>
                <th className="px-5 py-3">Nama Barang</th>
                <th className="px-5 py-3 text-right">Jumlah</th>
                <th className="px-5 py-3">Kondisi</th>
                <th className="px-5 py-3">Tanggal Masuk</th>
                <th className="px-5 py-3">Keterangan</th>
                {isAdmin && <th className="px-5 py-3 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-line)]/80">
              {inventaris.length === 0 ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 7 : 6}
                    className="px-5 py-10 text-center text-sm text-[var(--color-ink-muted)]"
                  >
                    Belum ada data inventaris.
                  </td>
                </tr>
              ) : (
                inventaris.map((item, idx) => {
                  const kondisi = item.Kondisi || 'Baik';
                  const isBaik = kondisi.toLowerCase() === 'baik';
                  const isRusakBerat = kondisi.toLowerCase().includes('berat');
                  return (
                    <tr
                      key={makeUniqueKey('inv', item.ID, idx, item.NamaBarang || 'barang')}
                      className="hover:bg-[var(--color-row-hover)] transition-colors duration-150"
                    >
                      <td className="px-4 py-3 text-center text-xs font-mono tabular-nums text-[var(--color-ink-muted)]">
                        {idx + 1}
                      </td>
                      <td className="px-5 py-3 font-semibold text-[var(--color-ink)]">
                        {item.NamaBarang || '-'}
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums font-bold text-[var(--color-teal)]">
                        {item.Jumlah ?? 0}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`text-xs font-bold ${
                            isBaik
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : isRusakBerat
                                ? 'text-rose-700 dark:text-rose-300'
                                : 'text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {kondisi}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-mono tabular-nums text-[var(--color-brass)] whitespace-nowrap">
                        {normalizeDateStr(item.TanggalMasuk) || '-'}
                      </td>
                      <td className="px-5 py-3 text-[var(--color-ink-secondary)] max-w-xs">
                        {item.Keterangan || '-'}
                      </td>
                      {isAdmin && (
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => onDelete(item.ID)}
                            aria-label={`Hapus ${item.NamaBarang}`}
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
