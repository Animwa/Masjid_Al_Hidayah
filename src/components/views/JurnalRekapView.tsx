import React, { useMemo } from 'react';
import { DailySummary, PresensiRecord } from '../../types';
import { CLASS_CONFIGS, makeUniqueKey, normalizeDateStr } from '../../utils/format';

interface JurnalRekapViewProps {
  dailySummaries: DailySummary[];
  presensiDetail: PresensiRecord[];
  isAdmin: boolean;
}

const CARD_HEADER_THEMES = [
  { bg: 'var(--band-emerald-bg)', border: 'var(--band-emerald-border)', title: 'var(--band-emerald-title)', count: 'var(--band-emerald-meta)' },
  { bg: 'var(--band-teal-bg)', border: 'var(--band-teal-border)', title: 'var(--band-teal-title)', count: 'var(--band-teal-meta)' },
  { bg: 'var(--band-sky-bg)', border: 'var(--band-sky-border)', title: 'var(--band-sky-title)', count: 'var(--band-sky-meta)' },
  { bg: 'var(--band-amber-bg)', border: 'var(--band-amber-border)', title: 'var(--band-amber-title)', count: 'var(--band-amber-meta)' },
];

export const JurnalRekapView: React.FC<JurnalRekapViewProps> = ({
  dailySummaries,
  presensiDetail,
  isAdmin,
}) => {
  const adminRecorderMap = useMemo(() => {
    const map = new Map<string, string>();
    if (!isAdmin) return map;
    presensiDetail.forEach((p) => {
      const key = `${p.Kelompok.toLowerCase()}||${p.Kelas.toLowerCase()}||${normalizeDateStr(p.Tanggal)}`;
      if (p.Admin) map.set(key, p.Admin);
    });
    return map;
  }, [isAdmin, presensiDetail]);

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[var(--color-line)]">
        <h2 className="text-xl font-bold text-[var(--color-heading)] tracking-tight">
          Rekapitulasi Jurnal
        </h2>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          Catatan materi, pengajar, kendala, dan kehadiran harian per kelas.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {CLASS_CONFIGS.map((cfg, themeIdx) => {
          const theme = CARD_HEADER_THEMES[themeIdx % CARD_HEADER_THEMES.length];
          const items = dailySummaries
            .filter((s) => {
              const matchKel = s.kelompok.toLowerCase() === cfg.kelompok.toLowerCase();
              const matchKls =
                cfg.kelompok === 'Caberawit' || cfg.kelompok === 'ASAD'
                  ? s.kelas.toLowerCase() === cfg.kelas.toLowerCase()
                  : true;
              return matchKel && matchKls;
            })
            .sort((a, b) => normalizeDateStr(b.tanggal).localeCompare(normalizeDateStr(a.tanggal)));

          return (
            <section
              key={`${cfg.kelompok}-${cfg.kelas}`}
              className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xl overflow-hidden flex flex-col"
            >
              <div
                className="px-5 py-3.5 border-b flex items-center justify-between gap-2"
                style={{ backgroundColor: theme.bg, borderBottomColor: theme.border }}
              >
                <h3 className="text-sm font-bold" style={{ color: theme.title }}>
                  {cfg.title}
                </h3>
                <span
                  className="text-xs font-semibold font-mono tabular-nums whitespace-nowrap"
                  style={{ color: theme.count }}
                >
                  {items.length} pertemuan
                </span>
              </div>

              <div className="p-5">
                {items.length === 0 ? (
                  <p className="text-sm text-[var(--color-ink-muted)] py-3">
                    Belum ada jurnal yang tercatat.
                  </p>
                ) : (
                  <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                    {items.map((j, idx) => {
                      const tgl = normalizeDateStr(j.tanggal);
                      const recKey = `${j.kelompok.toLowerCase()}||${j.kelas.toLowerCase()}||${tgl}`;
                      const recordedBy = adminRecorderMap.get(recKey);

                      return (
                        <article
                          key={makeUniqueKey('jrn', `${cfg.kelompok}-${cfg.kelas}-${tgl}`, idx, 'entry')}
                          className="pb-3 border-b border-[var(--color-line)]/70 last:border-b-0 last:pb-0 space-y-1.5 text-sm"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[var(--color-teal)] font-mono tabular-nums">
                              {j.hari}, {tgl}
                            </span>
                            <span className="text-xs text-[var(--color-brass)] font-semibold">
                              {j.jenisKegiatan || 'Pengajian Rutin'}
                            </span>
                          </div>

                          <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                            <span className="text-emerald-700 dark:text-emerald-300 font-bold">
                              Hadir: {j.hadir}
                            </span>
                            <span className="text-amber-600 dark:text-amber-300 font-bold">
                              Izin: {j.izin}
                            </span>
                            <span className="text-rose-600 dark:text-rose-300 font-bold">
                              Alfa: {j.alfa}
                            </span>
                          </div>

                          <p className="text-xs text-[var(--color-ink-secondary)]">
                            <span className="font-semibold text-[var(--color-heading)]">Pemateri:</span>{' '}
                            {j.pemateri || '-'}
                          </p>
                          <p className="text-xs text-[var(--color-ink-secondary)] leading-relaxed">
                            <span className="font-semibold text-[var(--color-heading)]">Capaian:</span>{' '}
                            {j.jurnal || '-'}
                          </p>
                          <p className="text-xs text-[var(--color-ink-muted)] leading-relaxed">
                            <span className="font-semibold text-[var(--color-ink-secondary)]">Kendala:</span>{' '}
                            {j.kendala || '-'}
                          </p>
                          {isAdmin && recordedBy && (
                            <p className="text-xs text-[var(--color-ink-muted)]">
                              Dicatat oleh: {recordedBy}
                            </p>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
