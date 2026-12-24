import React, { useMemo, useState } from 'react';
import { FileText } from 'lucide-react';
import {
  DailySummary,
  JamaahItem,
  MonitoringSummary,
  PresensiRecord,
} from '../../types';
import {
  filterJamaahByMonitoringOption,
  getOneMonthAgoJakarta,
  getTodayJakarta,
  makeUniqueKey,
  normalizeDateStr,
} from '../../utils/format';
import { LembarKerjaModal } from '../modals/LembarKerjaModal';

interface MonitoringViewProps {
  jamaah: JamaahItem[];
  monitoringSummaries: MonitoringSummary[];
  dailySummaries: DailySummary[];
  presensiDetail: PresensiRecord[];
  isAdmin: boolean;
}

export const MonitoringView: React.FC<MonitoringViewProps> = ({
  jamaah,
  monitoringSummaries,
  dailySummaries,
  presensiDetail,
  isAdmin,
}) => {
  const [selectedFilter, setSelectedFilter] = useState('Semua');
  const [startDate, setStartDate] = useState(() => (isAdmin ? getOneMonthAgoJakarta() : ''));
  const [endDate, setEndDate] = useState(() => (isAdmin ? getTodayJakarta() : ''));
  const [showPrintModal, setShowPrintModal] = useState(false);

  const effectiveStart = isAdmin ? startDate : '';
  const effectiveEnd = isAdmin ? endDate : '';

  const targetJamaah = useMemo(
    () => filterJamaahByMonitoringOption(jamaah, selectedFilter),
    [jamaah, selectedFilter]
  );

  const summaryMap = useMemo(() => {
    const map = new Map<string, MonitoringSummary>();
    monitoringSummaries.forEach((s) => map.set(s.namaKey, s));
    return map;
  }, [monitoringSummaries]);

  const rows = useMemo(() => {
    return targetJamaah.map((j) => {
      const namaKey = (j.Nama || '').trim().toLowerCase();
      const isCaberawit = (j.Kelompok || '').trim().toLowerCase() === 'caberawit';

      if (isAdmin && presensiDetail.length > 0) {
        let hadir = 0;
        let izin = 0;
        let alfa = 0;
        let attendedAsad = false;
        let karakterSudah = 0;
        let karakterTotal = 0;
        const izinReasons: string[] = [];

        presensiDetail.forEach((p) => {
          const pDate = normalizeDateStr(p.Tanggal);
          if (effectiveStart && pDate < effectiveStart) return;
          if (effectiveEnd && pDate > effectiveEnd) return;
          if ((p.NamaJamaah || '').trim().toLowerCase() !== namaKey) return;

          if ((p.Kelompok || '').trim() === 'ASAD') {
            if (p.StatusPresensi === 'Hadir') attendedAsad = true;
          } else {
            if (p.StatusPresensi === 'Hadir') hadir++;
            else if (p.StatusPresensi === 'Izin') {
              izin++;
              if (p.Keterangan && p.Keterangan.trim()) {
                izinReasons.push(p.Keterangan.trim());
              }
            } else if (p.StatusPresensi === 'Alfa') alfa++;

            if (isCaberawit) {
              karakterTotal++;
              if (p.Karakter29 === 'Sudah') karakterSudah++;
            }
          }
        });

        return {
          jamaah: j,
          isCaberawit,
          hadir,
          izin,
          alfa,
          attendedAsad,
          karakterSudah,
          karakterTotal,
          izinReasons,
        };
      }

      const agg = summaryMap.get(namaKey);
      return {
        jamaah: j,
        isCaberawit,
        hadir: agg?.hadir ?? 0,
        izin: agg?.izin ?? 0,
        alfa: agg?.alfa ?? 0,
        attendedAsad: agg?.hadirAsad ?? false,
        karakterSudah: agg?.karakterSudah ?? 0,
        karakterTotal: agg?.karakterTotal ?? 0,
        izinReasons: [] as string[],
      };
    });
  }, [targetJamaah, isAdmin, presensiDetail, effectiveStart, effectiveEnd, summaryMap]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[var(--color-line)]">
        <div>
          <h2 className="text-xl font-bold text-[var(--color-heading)] tracking-tight">
            Monitoring Kehadiran
          </h2>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Frekuensi kehadiran, keaktifan ASAD, dan 29 Karakter Caberawit.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowPrintModal(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0"
        >
          <FileText className="w-4 h-4 text-[var(--color-gold)]" />
          <span>Lembar Kerja</span>
        </button>
      </div>

      <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xl p-3.5 flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-xs font-semibold text-[var(--color-heading)] mb-1">
            Kelompok / Kelas
          </label>
          <select
            value={selectedFilter}
            onChange={(e) => setSelectedFilter(e.target.value)}
            className="h-9 px-3 text-xs font-medium border border-[var(--color-line-strong)] rounded-lg bg-[var(--color-surface-muted)] text-[var(--color-ink)] focus-visible:outline-none focus-visible:bg-[var(--color-surface)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]/25 focus-visible:border-[var(--color-accent)]"
          >
            <option value="Semua">Semua Kelompok</option>
            <optgroup label="Caberawit">
              <option value="Caberawit">Semua Caberawit</option>
              <option value="Caberawit A">Caberawit A</option>
              <option value="Caberawit B">Caberawit B</option>
              <option value="Caberawit C">Caberawit C</option>
              <option value="Caberawit D">Caberawit D</option>
            </optgroup>
            <optgroup label="Kelompok Usia Lain">
              <option value="Pra Remaja">Pra Remaja</option>
              <option value="Remaja">Remaja</option>
              <option value="Muda-Mudi">Muda-Mudi</option>
              <option value="Bapak-Bapak">Bapak-Bapak</option>
              <option value="Ibu-Ibu">Ibu-Ibu</option>
            </optgroup>
          </select>
        </div>

        {isAdmin && (
          <>
            <div>
              <label className="block text-xs font-semibold text-[var(--color-heading)] mb-1">
                Mulai
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-9 px-2.5 text-xs font-mono border border-[var(--color-line-strong)] rounded-lg bg-[var(--color-surface-muted)] text-[var(--color-ink)] focus-visible:outline-none focus-visible:bg-[var(--color-surface)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]/25 focus-visible:border-[var(--color-accent)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--color-heading)] mb-1">
                Akhir
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-9 px-2.5 text-xs font-mono border border-[var(--color-line-strong)] rounded-lg bg-[var(--color-surface-muted)] text-[var(--color-ink)] focus-visible:outline-none focus-visible:bg-[var(--color-surface)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]/25 focus-visible:border-[var(--color-accent)]"
              />
            </div>
          </>
        )}
      </div>

      <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[var(--color-thead)] border-b border-[var(--color-thead-border)] text-xs font-bold text-[var(--color-heading)] whitespace-nowrap">
              <tr>
                <th className="px-4 py-3 text-center w-12">No</th>
                <th className="px-4 py-3">Nama Jamaah</th>
                <th className="px-4 py-3">Kelompok / Kelas</th>
                <th className="px-3 py-3 text-right text-emerald-800 dark:text-emerald-300">Hadir</th>
                <th className="px-3 py-3 text-right text-amber-800 dark:text-amber-300">Izin</th>
                <th className="px-3 py-3 text-right text-rose-800 dark:text-rose-300">Alfa</th>
                {isAdmin && <th className="px-4 py-3">Alasan Izin</th>}
                <th className="px-4 py-3 text-center">Hadir ASAD</th>
                <th className="px-4 py-3 text-center">29 Karakter</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-line)]/70">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 9 : 8}
                    className="px-4 py-10 text-center text-sm text-[var(--color-ink-muted)]"
                  >
                    Tidak ada data jamaah pada kelompok/kelas ini.
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => {
                  const j = row.jamaah;
                  const displayKelas = row.isCaberawit
                    ? `${j.Kelompok} (${j.Kelas || 'Caberawit A'})`
                    : j.Kelompok;
                  const reasonText =
                    row.izinReasons.length > 0 ? row.izinReasons.join('; ') : '-';

                  return (
                    <tr
                      key={makeUniqueKey('mon', j.ID, idx, j.Nama)}
                      className="hover:bg-[var(--color-row-hover)] transition-colors duration-150"
                    >
                      <td className="px-4 py-3 text-center text-xs font-mono tabular-nums text-[var(--color-ink-muted)]">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[var(--color-heading)] whitespace-nowrap">
                        {j.Nama}
                      </td>
                      <td className="px-4 py-3 font-medium text-[var(--color-teal)] whitespace-nowrap">
                        {displayKelas}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-300">
                        {row.hadir}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums font-bold text-amber-600 dark:text-amber-300">
                        {row.izin}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums font-bold text-rose-600 dark:text-rose-300">
                        {row.alfa}
                      </td>
                      {isAdmin && (
                        <td
                          className="px-4 py-3 text-xs text-[var(--color-ink-secondary)] max-w-xs truncate"
                          title={reasonText}
                        >
                          {reasonText}
                        </td>
                      )}
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <span
                          className={`text-xs font-bold ${
                            row.attendedAsad
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-[var(--color-ink-muted)]'
                          }`}
                        >
                          {row.attendedAsad ? 'Hadir' : 'Belum'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap font-mono tabular-nums text-xs">
                        {row.isCaberawit ? (
                          row.karakterTotal > 0 && row.karakterSudah > 0 ? (
                            <span className="font-bold text-[var(--color-teal)]">
                              {row.karakterSudah}/{row.karakterTotal} Sudah
                            </span>
                          ) : (
                            <span className="text-[var(--color-brass)] font-sans font-medium">Belum</span>
                          )
                        ) : (
                          '-'
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <LembarKerjaModal
        open={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        selectedFilter={selectedFilter}
        startDate={effectiveStart}
        endDate={effectiveEnd}
        targetJamaah={targetJamaah}
        dailySummaries={dailySummaries}
        presensiDetail={isAdmin ? presensiDetail : []}
        isAdmin={isAdmin}
      />
    </div>
  );
};
