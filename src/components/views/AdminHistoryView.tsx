import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { PresensiRecord } from '../../types';
import { makeUniqueKey, normalizeDateStr } from '../../utils/format';

interface AdminHistoryViewProps {
  presensiDetail: PresensiRecord[];
}

export const AdminHistoryView: React.FC<AdminHistoryViewProps> = ({
  presensiDetail,
}) => {
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...presensiDetail]
      .filter((p) => {
        if (dateFilter && normalizeDateStr(p.Tanggal) !== dateFilter) return false;
        if (!q) return true;
        return (
          (p.NamaJamaah || '').toLowerCase().includes(q) ||
          (p.Kelompok || '').toLowerCase().includes(q) ||
          (p.Kelas || '').toLowerCase().includes(q) ||
          (p.Keterangan || '').toLowerCase().includes(q) ||
          (p.Admin || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const dCmp = normalizeDateStr(b.Tanggal).localeCompare(normalizeDateStr(a.Tanggal));
        if (dCmp !== 0) return dCmp;
        return (b.Timestamp || '').localeCompare(a.Timestamp || '');
      });
  }, [presensiDetail, search, dateFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[var(--color-line)]">
        <div>
          <h2 className="text-xl font-bold text-[var(--color-heading)] tracking-tight">
            Riwayat Detail Presensi
          </h2>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Catatan kehadiran, alasan izin, 29 Karakter, serta pencatat.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--color-accent-text)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari jamaah, alasan, pencatat..."
              className="h-9 pl-9 pr-3 text-xs border border-[var(--color-line-strong)] rounded-lg bg-[var(--color-surface-muted)] text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/75 focus-visible:outline-none focus-visible:bg-[var(--color-surface)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]/25 focus-visible:border-[var(--color-accent)]"
            />
          </div>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="h-9 px-2.5 text-xs font-mono border border-[var(--color-line-strong)] rounded-lg bg-[var(--color-surface-muted)] text-[var(--color-ink)] focus-visible:outline-none focus-visible:bg-[var(--color-surface)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]/25 focus-visible:border-[var(--color-accent)]"
          />
        </div>
      </div>

      <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[var(--color-thead)] border-b border-[var(--color-thead-border)] font-bold text-[var(--color-heading)] whitespace-nowrap">
              <tr>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Nama Jamaah</th>
                <th className="px-4 py-3">Kelompok / Kelas</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Alasan Izin</th>
                <th className="px-4 py-3">29 Karakter</th>
                <th className="px-4 py-3">Pencatat</th>
                <th className="px-4 py-3">Waktu Simpan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-line)]/70">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-[var(--color-ink-muted)]">
                    Tidak ada riwayat detail yang ditemukan.
                  </td>
                </tr>
              ) : (
                filtered.slice(0, 300).map((p, idx) => (
                  <tr
                    key={makeUniqueKey('hist', p.ID, idx, p.NamaJamaah)}
                    className="hover:bg-[var(--color-row-hover)] transition-colors duration-150"
                  >
                    <td className="px-4 py-2.5 font-mono tabular-nums font-semibold text-[var(--color-teal)] whitespace-nowrap">
                      {normalizeDateStr(p.Tanggal)}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-[var(--color-heading)] whitespace-nowrap">
                      {p.NamaJamaah}
                    </td>
                    <td className="px-4 py-2.5 text-[var(--color-ink-secondary)] whitespace-nowrap">
                      {p.Kelompok}
                      {p.Kelas && p.Kelas !== 'Umum' ? ` (${p.Kelas})` : ''}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span
                        className={`font-bold ${
                          p.StatusPresensi === 'Hadir'
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : p.StatusPresensi === 'Izin'
                              ? 'text-amber-600 dark:text-amber-300'
                              : 'text-rose-600 dark:text-rose-300'
                        }`}
                      >
                        {p.StatusPresensi}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-[var(--color-ink-secondary)] max-w-xs truncate">
                      {p.Keterangan || '-'}
                    </td>
                    <td className="px-4 py-2.5 text-[var(--color-brass)] font-medium whitespace-nowrap">
                      {p.Kelompok === 'Caberawit' ? p.Karakter29 : '-'}
                    </td>
                    <td className="px-4 py-2.5 text-[var(--color-ink-secondary)] whitespace-nowrap">
                      {p.Admin || '-'}
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums text-[var(--color-ink-muted)] whitespace-nowrap">
                      {p.Timestamp || '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
