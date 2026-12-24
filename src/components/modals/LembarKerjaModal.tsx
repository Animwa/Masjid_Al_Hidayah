import React, { useMemo } from 'react';
import { Printer, X } from 'lucide-react';
import { DailySummary, JamaahItem, PresensiRecord } from '../../types';
import {
  getTodayJakarta,
  normalizeDateStr,
  parseMateriCaberawit,
} from '../../utils/format';

interface LembarKerjaModalProps {
  open: boolean;
  onClose: () => void;
  selectedFilter: string;
  startDate: string;
  endDate: string;
  targetJamaah: JamaahItem[];
  dailySummaries: DailySummary[];
  presensiDetail: PresensiRecord[];
  isAdmin: boolean;
}

const DAYS_LIST = [
  { name: 'Senin', dayNum: 1 },
  { name: 'Selasa', dayNum: 2 },
  { name: 'Rabu', dayNum: 3 },
  { name: 'Kamis', dayNum: 4 },
  { name: 'Jumat', dayNum: 5 },
  { name: 'Sabtu', dayNum: 6 },
  { name: 'Minggu', dayNum: 0 },
];

export const LembarKerjaModal: React.FC<LembarKerjaModalProps> = ({
  open,
  onClose,
  selectedFilter,
  startDate,
  endDate,
  targetJamaah,
  dailySummaries,
  presensiDetail,
  isAdmin,
}) => {
  const worksheet = useMemo(() => {
    const totalL = targetJamaah.filter((j) => {
      const g = (j.Gender || '').trim().toLowerCase();
      return g === 'laki-laki' || g === 'l';
    }).length;
    const totalP = targetJamaah.filter((j) => {
      const g = (j.Gender || '').trim().toLowerCase();
      return g === 'perempuan' || g === 'p';
    }).length;
    const totalJamaah = targetJamaah.length;

    const genderMap = new Map<string, string>();
    targetJamaah.forEach((j) => {
      genderMap.set((j.Nama || '').trim().toLowerCase(), (j.Gender || '').trim().toLowerCase());
    });

    const dailyCounts: Record<string, { L: number; P: number; total: number }> = {};

    if (isAdmin && presensiDetail.length > 0) {
      presensiDetail.forEach((p) => {
        const dStr = normalizeDateStr(p.Tanggal);
        if (!dStr) return;
        if (startDate && dStr < startDate) return;
        if (endDate && dStr > endDate) return;

        const pKel = (p.Kelompok || '').trim().toLowerCase();
        const pKls = (p.Kelas || '').trim().toLowerCase();
        const f = selectedFilter.toLowerCase();
        const match =
          f === 'semua'
            ? true
            : f === 'caberawit'
              ? pKel === 'caberawit'
              : f.startsWith('caberawit ')
                ? pKel === 'caberawit' && pKls === f
                : pKel === f;
        if (!match) return;

        if (!dailyCounts[dStr]) dailyCounts[dStr] = { L: 0, P: 0, total: 0 };
        if (p.StatusPresensi === 'Hadir') {
          const g = genderMap.get((p.NamaJamaah || '').trim().toLowerCase()) || '';
          if (g === 'laki-laki' || g === 'l') dailyCounts[dStr].L++;
          else dailyCounts[dStr].P++;
          dailyCounts[dStr].total++;
        }
      });
    } else {
      dailySummaries.forEach((s) => {
        const dStr = normalizeDateStr(s.tanggal);
        if (!dStr) return;
        if (startDate && dStr < startDate) return;
        if (endDate && dStr > endDate) return;
        const sKel = s.kelompok.toLowerCase();
        const sKls = s.kelas.toLowerCase();
        const f = selectedFilter.toLowerCase();
        const match =
          f === 'semua'
            ? true
            : f === 'caberawit'
              ? sKel === 'caberawit'
              : f.startsWith('caberawit ')
                ? sKel === 'caberawit' && sKls === f
                : sKel === f;
        if (!match) return;
        if (!dailyCounts[dStr]) dailyCounts[dStr] = { L: 0, P: 0, total: 0 };
        dailyCounts[dStr].total += s.hadir;
      });
    }

    const journals = dailySummaries
      .filter((s) => {
        const dStr = normalizeDateStr(s.tanggal);
        if (!dStr) return false;
        if (startDate && dStr < startDate) return false;
        if (endDate && dStr > endDate) return false;
        const sKel = s.kelompok.toLowerCase();
        const sKls = s.kelas.toLowerCase();
        const f = selectedFilter.toLowerCase();
        if (f === 'semua') return true;
        if (f === 'caberawit') return sKel === 'caberawit';
        if (f.startsWith('caberawit ')) return sKel === 'caberawit' && sKls === f;
        return sKel === f;
      })
      .sort((a, b) => normalizeDateStr(a.tanggal).localeCompare(normalizeDateStr(b.tanggal)));

    const sortedDates = Object.keys(dailyCounts).sort();
    const baseStr = startDate || sortedDates[0] || getTodayJakarta();
    const [by, bm, bd] = baseStr.split('-').map(Number);
    const baseDate = new Date(by, bm - 1, bd, 12, 0, 0);

    const matrix: Array<Array<{ L: number; P: number; total: number } | null>> = Array.from(
      { length: 7 },
      () => Array(5).fill(null)
    );
    const weekTotals = [0, 0, 0, 0, 0];
    const weekDaysCount = [0, 0, 0, 0, 0];

    sortedDates.forEach((dStr) => {
      const [y, m, d] = dStr.split('-').map(Number);
      const cur = new Date(y, m - 1, d, 12, 0, 0);
      const dayRowIdx = DAYS_LIST.findIndex((item) => item.dayNum === cur.getDay());
      const diffDays = Math.floor((cur.getTime() - baseDate.getTime()) / 86400000);
      const weekIdx = Math.min(Math.max(Math.floor(diffDays / 7), 0), 4);
      if (dayRowIdx !== -1) {
        matrix[dayRowIdx][weekIdx] = dailyCounts[dStr];
        weekTotals[weekIdx] += dailyCounts[dStr].total;
        weekDaysCount[weekIdx]++;
      }
    });

    return {
      totalL,
      totalP,
      totalJamaah,
      matrix,
      weekTotals,
      weekDaysCount,
      journals,
      isCaberawitScope: selectedFilter.toLowerCase().includes('caberawit'),
      hasGenderBreakdown: isAdmin && presensiDetail.length > 0,
    };
  }, [targetJamaah, dailySummaries, presensiDetail, selectedFilter, startDate, endDate, isAdmin]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 p-4 flex items-center justify-center print-root"
      role="dialog"
      aria-modal="true"
      aria-label="Lembar Kerja Presensi"
    >
      <div className="paper-sheet bg-white border border-[var(--color-line)] rounded-xl shadow-xl w-full max-w-6xl max-h-[92vh] flex flex-col print-root">
        <div className="no-print flex items-center justify-between px-6 py-4 border-b border-[var(--color-line)] shrink-0">
          <h3 className="text-base font-semibold text-[var(--color-ink)]">
            Pratinjau Lembar Kerja — {selectedFilter}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-lg transition-colors duration-150"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak / Simpan PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau"
              className="p-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] rounded-md transition-colors duration-150"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-auto space-y-5 text-xs text-[var(--color-ink)] print-root">
          <div className="border-b border-[var(--color-forest)] pb-3">
            <h2 className="text-base font-bold text-[var(--color-forest)]">
              Lembar Kerja Presensi &amp; Capaian Pembelajaran
            </h2>
            <p className="text-[var(--color-ink-secondary)] mt-1">
              Masjid Al Hidayah &middot; Kelompok/Kelas: <strong>{selectedFilter}</strong>{' '}
              &middot; Periode: <strong>{startDate || 'Awal'} s/d {endDate || 'Akhir'}</strong>
            </p>
            <p className="text-[var(--color-ink-secondary)] mt-1 font-mono tabular-nums">
              Laki-Laki (L): {worksheet.totalL} Org &middot; Perempuan (P): {worksheet.totalP} Org &middot; Total Jamaah: {worksheet.totalJamaah} Org
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-[var(--color-line-strong)] text-center">
              <thead className="bg-[var(--color-surface-subtle)]">
                <tr>
                  <th className="border border-[var(--color-line-strong)] px-3 py-2 text-left">HARI</th>
                  {[1, 2, 3, 4, 5].map((w) => (
                    <th key={w} className="border border-[var(--color-line-strong)] px-3 py-2">
                      MINGGU {w}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {DAYS_LIST.map((day, rIdx) => (
                  <tr key={day.name}>
                    <td className="border border-[var(--color-line-strong)] px-3 py-1.5 text-left font-semibold bg-[var(--color-surface-subtle)]/70">
                      {day.name}
                    </td>
                    {[0, 1, 2, 3, 4].map((wIdx) => {
                      const cell = worksheet.matrix[rIdx][wIdx];
                      return (
                        <td
                          key={wIdx}
                          className="border border-[var(--color-line-strong)] px-2 py-1.5 font-mono tabular-nums"
                        >
                          {cell
                            ? worksheet.hasGenderBreakdown
                              ? `Tot: ${cell.total} | L: ${cell.L} | P: ${cell.P}`
                              : `Hadir: ${cell.total}`
                            : '-'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr className="bg-[var(--color-surface-subtle)] font-bold">
                  <td className="border border-[var(--color-line-strong)] px-3 py-1.5 text-left">RATA-RATA</td>
                  {[0, 1, 2, 3, 4].map((wIdx) => {
                    const cnt = worksheet.weekDaysCount[wIdx];
                    if (cnt > 0 && worksheet.totalJamaah > 0) {
                      const avg = (worksheet.weekTotals[wIdx] / cnt).toFixed(1);
                      const pct = ((Number(avg) / worksheet.totalJamaah) * 100).toFixed(1);
                      return (
                        <td key={wIdx} className="border border-[var(--color-line-strong)] px-2 py-1.5 font-mono tabular-nums">
                          {avg} Org ({pct}%)
                        </td>
                      );
                    }
                    return (
                      <td key={wIdx} className="border border-[var(--color-line-strong)] px-2 py-1.5">
                        -
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-[var(--color-forest)] border-b border-[var(--color-line)] pb-1">
              Rekapitulasi Capaian Materi &amp; Kendala KBM
            </h4>
            {worksheet.journals.length === 0 ? (
              <p className="text-[var(--color-ink-muted)] italic">
                Belum ada catatan materi pembelajaran pada periode ini.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-[var(--color-line-strong)] text-[11px]">
                  <thead className="bg-[var(--color-surface-subtle)]">
                    {worksheet.isCaberawitScope ? (
                      <tr>
                        <th className="border border-[var(--color-line-strong)] px-2 py-1.5">Tgl &amp; Hari</th>
                        <th className="border border-[var(--color-line-strong)] px-2 py-1.5">Pemateri</th>
                        <th className="border border-[var(--color-line-strong)] px-2 py-1.5">Akhlak</th>
                        <th className="border border-[var(--color-line-strong)] px-2 py-1.5">Tilawati</th>
                        <th className="border border-[var(--color-line-strong)] px-2 py-1.5">Bacaan</th>
                        <th className="border border-[var(--color-line-strong)] px-2 py-1.5">Tajwid</th>
                        <th className="border border-[var(--color-line-strong)] px-2 py-1.5">Makna Qur&apos;an</th>
                        <th className="border border-[var(--color-line-strong)] px-2 py-1.5">Makna Hadist</th>
                        <th className="border border-[var(--color-line-strong)] px-2 py-1.5">Dalil</th>
                        <th className="border border-[var(--color-line-strong)] px-2 py-1.5">Surat</th>
                        <th className="border border-[var(--color-line-strong)] px-2 py-1.5">Doa</th>
                        <th className="border border-[var(--color-line-strong)] px-2 py-1.5">BCM</th>
                        <th className="border border-[var(--color-line-strong)] px-2 py-1.5">Praktek</th>
                        <th className="border border-[var(--color-line-strong)] px-2 py-1.5 bg-rose-50 text-rose-900">
                          Kendala KBM
                        </th>
                      </tr>
                    ) : (
                      <tr>
                        <th className="border border-[var(--color-line-strong)] px-2 py-1.5 w-28">Tgl &amp; Hari</th>
                        <th className="border border-[var(--color-line-strong)] px-2 py-1.5 w-36">Pemateri</th>
                        <th className="border border-[var(--color-line-strong)] px-2 py-1.5">Capaian Materi / Jurnal</th>
                        <th className="border border-[var(--color-line-strong)] px-2 py-1.5 w-56 bg-rose-50 text-rose-900">
                          Kendala KBM
                        </th>
                      </tr>
                    )}
                  </thead>
                  <tbody>
                    {worksheet.journals.map((j, idx) => {
                      const tgl = normalizeDateStr(j.tanggal);
                      if (worksheet.isCaberawitScope) {
                        const m = parseMateriCaberawit(j.materiCaberawit);
                        return (
                          <tr key={`${tgl}-${idx}`}>
                            <td className="border border-[var(--color-line-strong)] px-2 py-1.5 text-center whitespace-nowrap">
                              <div className="font-semibold">{j.hari}</div>
                              <div className="font-mono text-[10px] text-[var(--color-ink-muted)]">{tgl}</div>
                            </td>
                            <td className="border border-[var(--color-line-strong)] px-2 py-1.5">{j.pemateri || '-'}</td>
                            <td className="border border-[var(--color-line-strong)] px-2 py-1.5">{m.akhlak || '-'}</td>
                            <td className="border border-[var(--color-line-strong)] px-2 py-1.5">{m.tilawati || '-'}</td>
                            <td className="border border-[var(--color-line-strong)] px-2 py-1.5">{m.bacaan || '-'}</td>
                            <td className="border border-[var(--color-line-strong)] px-2 py-1.5">{m.tajwid || '-'}</td>
                            <td className="border border-[var(--color-line-strong)] px-2 py-1.5">{m.maknaQuran || '-'}</td>
                            <td className="border border-[var(--color-line-strong)] px-2 py-1.5">{m.maknaHadist || '-'}</td>
                            <td className="border border-[var(--color-line-strong)] px-2 py-1.5">{m.hafalanDalil || '-'}</td>
                            <td className="border border-[var(--color-line-strong)] px-2 py-1.5">{m.hafalanSurat || '-'}</td>
                            <td className="border border-[var(--color-line-strong)] px-2 py-1.5">{m.hafalanDoa || '-'}</td>
                            <td className="border border-[var(--color-line-strong)] px-2 py-1.5">{m.bcm || '-'}</td>
                            <td className="border border-[var(--color-line-strong)] px-2 py-1.5">{m.praktek || '-'}</td>
                            <td className="border border-[var(--color-line-strong)] px-2 py-1.5 bg-rose-50/40 text-rose-900">
                              {j.kendala || '-'}
                            </td>
                          </tr>
                        );
                      }
                      return (
                        <tr key={`${tgl}-${idx}`}>
                          <td className="border border-[var(--color-line-strong)] px-2 py-1.5 text-center whitespace-nowrap">
                            <div className="font-semibold">{j.hari}</div>
                            <div className="font-mono text-[10px] text-[var(--color-ink-muted)]">{tgl}</div>
                          </td>
                          <td className="border border-[var(--color-line-strong)] px-2 py-1.5">{j.pemateri || '-'}</td>
                          <td className="border border-[var(--color-line-strong)] px-2 py-1.5">{j.jurnal || '-'}</td>
                          <td className="border border-[var(--color-line-strong)] px-2 py-1.5 bg-rose-50/40 text-rose-900">
                            {j.kendala || '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="flex justify-between text-center pt-6">
            <div>
              <p>Mengetahui,</p>
              <p className="mt-12 font-semibold">Ketua Pengurus</p>
            </div>
            <div>
              <p>Dicetak pada: {getTodayJakarta()}</p>
              <p className="mt-12 font-semibold">Pengajar</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
