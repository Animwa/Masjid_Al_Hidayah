import React from 'react';
import { CalendarPlus, Trash2, Calendar } from 'lucide-react';
import { KegiatanItem } from '../../types';
import { formatTimeClean, makeUniqueKey, normalizeDateStr } from '../../utils/format';

interface BerandaViewProps {
  kegiatan: KegiatanItem[];
  isAdmin: boolean;
  onAdd: () => void;
  onDelete: (id: string) => void;
}

const CARD_BANDS = [
  { bg: 'var(--band-emerald-bg)', date: 'var(--band-emerald-title)', time: 'var(--color-brass)' },
  { bg: 'var(--band-teal-bg)', date: 'var(--band-teal-title)', time: 'var(--color-brass)' },
  { bg: 'var(--band-amber-bg)', date: 'var(--band-amber-title)', time: 'var(--color-accent-text)' },
];

export const BerandaView: React.FC<BerandaViewProps> = ({
  kegiatan,
  isAdmin,
  onAdd,
  onDelete,
}) => {
  return (
    <div className="space-y-6">
      <section className="bg-[var(--color-accent)] rounded-xl p-6 sm:p-7 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 overflow-hidden">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
            Agenda Kegiatan &amp; Pengajian
          </h2>
          <p className="mt-1.5 text-sm text-[#e0f5eb] max-w-xl">
            Jadwal kegiatan mendatang Masjid Al Hidayah.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-[#0a3b2c] bg-[var(--color-gold)] hover:bg-[var(--color-gold-hover)] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>Tambah Kegiatan</span>
          </button>
        )}
      </section>

      {kegiatan.length === 0 ? (
        <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xl p-12 text-center">
          <Calendar className="w-9 h-9 text-[var(--color-accent-text)]/50 mx-auto mb-3" />
          <p className="text-sm font-semibold text-[var(--color-heading)]">
            Belum ada agenda kegiatan.
          </p>
          <p className="text-xs text-[var(--color-ink-muted)] mt-1">
            Jadwal yang ditambahkan akan tampil di sini.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {kegiatan.map((item, idx) => {
            const cleanDate = normalizeDateStr(item.Tanggal) || '-';
            const cleanTime = formatTimeClean(item.Jam);
            const tone = CARD_BANDS[idx % CARD_BANDS.length];
            return (
              <article
                key={makeUniqueKey('keg', item.ID, idx, item.Kegiatan || 'agenda')}
                className="bg-[var(--color-surface)] border border-[var(--color-line)] hover:border-[var(--color-accent)]/60 rounded-xl overflow-hidden flex flex-col justify-between transition-colors duration-150"
              >
                <div>
                  <div
                    className="px-5 py-2.5 flex items-center gap-2 text-xs font-semibold tabular-nums flex-wrap"
                    style={{ backgroundColor: tone.bg }}
                  >
                    <span style={{ color: tone.date }}>
                      {item.Hari || '-'}, {cleanDate}
                    </span>
                    <span className="text-[var(--color-ink-muted)]" aria-hidden="true">
                      &middot;
                    </span>
                    <span className="font-mono" style={{ color: tone.time }}>
                      {cleanTime}
                    </span>
                  </div>

                  <div className="p-5 space-y-3">
                    <div>
                      <h3 className="text-base font-bold text-[var(--color-heading)] leading-snug">
                        {item.Kegiatan || '-'}
                      </h3>
                      <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
                        Pemateri:{' '}
                        <span className="font-semibold text-[var(--color-teal)]">
                          {item.Pemateri || '-'}
                        </span>
                      </p>
                    </div>

                    <p className="text-sm text-[var(--color-ink-secondary)] leading-relaxed border-t border-[var(--color-line)] pt-3">
                      {item.Keterangan || 'Tidak ada catatan tambahan.'}
                    </p>
                  </div>
                </div>

                {isAdmin && (
                  <div className="flex justify-end px-5 py-2.5 bg-[var(--color-surface-muted)] border-t border-[var(--color-line)]">
                    <button
                      type="button"
                      onClick={() => onDelete(item.ID)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/60 rounded-lg transition-colors duration-150"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus Agenda</span>
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
