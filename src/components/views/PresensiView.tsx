import React, { useEffect, useMemo, useState } from 'react';
import { Save, Loader2 } from 'lucide-react';
import {
  DailySummary,
  JamaahItem,
  MateriCaberawit,
  PresensiRecord,
} from '../../types';
import {
  ASAD_CLASSES,
  CABERAWIT_CLASSES,
  EMPTY_MATERI,
  KELOMPOK_LIST,
  computeDayName,
  filterJamaahForClass,
  getTodayJakarta,
  makeUniqueKey,
  normalizeDateStr,
  parseMateriCaberawit,
} from '../../utils/format';

interface DraftEntry {
  status: 'Hadir' | 'Izin' | 'Alfa';
  keterangan: string;
  karakter29: 'Sudah' | 'Belum';
}

interface PresensiViewProps {
  jamaah: JamaahItem[];
  dailySummaries: DailySummary[];
  presensiDetail: PresensiRecord[];
  isAdmin: boolean;
  canManagePresensi: boolean;
  saving: boolean;
  onSaveBatch: (records: Array<Record<string, unknown>>) => Promise<boolean>;
  onLoadPresensiKelas?: (
    kelompok: string,
    kelas: string,
    tanggal: string
  ) => Promise<PresensiRecord[]>;
}

const MATERI_FIELDS: Array<{ key: keyof MateriCaberawit; label: string }> = [
  { key: 'akhlak', label: 'Akhlakul Karimah' },
  { key: 'tilawati', label: 'Peraga Tilawati' },
  { key: 'bacaan', label: 'Bacaan' },
  { key: 'tajwid', label: 'Tajwid' },
  { key: 'maknaQuran', label: "Makna Al-Qur'an" },
  { key: 'maknaHadist', label: 'Makna Al-Hadist' },
  { key: 'hafalanDalil', label: 'Hafalan Dalil' },
  { key: 'hafalanSurat', label: 'Hafalan Surat' },
  { key: 'hafalanDoa', label: 'Hafalan Doa' },
  { key: 'bcm', label: 'BCM' },
  { key: 'praktek', label: 'Praktek' },
];

const STATUS_OPTIONS: Array<{
  value: DraftEntry['status'];
  label: string;
  pillClass: string;
  activeTextClass: string;
  focusRingClass: string;
}> = [
  {
    value: 'Hadir',
    label: 'Hadir',
    pillClass: 'bg-emerald-700 dark:bg-emerald-500 shadow-sm shadow-emerald-950/25',
    activeTextClass: 'text-white dark:text-[#042117]',
    focusRingClass: 'focus-visible:ring-emerald-600/45',
  },
  {
    value: 'Izin',
    label: 'Izin',
    pillClass: 'bg-amber-700 dark:bg-amber-400 shadow-sm shadow-amber-950/25',
    activeTextClass: 'text-white dark:text-[#2b1a02]',
    focusRingClass: 'focus-visible:ring-amber-500/45',
  },
  {
    value: 'Alfa',
    label: 'Alfa',
    pillClass: 'bg-rose-600 dark:bg-rose-500 shadow-sm shadow-rose-950/25',
    activeTextClass: 'text-white dark:text-[#28060d]',
    focusRingClass: 'focus-visible:ring-rose-500/45',
  },
];

const StatusSegmentedControl: React.FC<{
  nama: string;
  value: DraftEntry['status'];
  onChange: (next: DraftEntry['status']) => void;
}> = ({ nama, value, onChange }) => {
  const activeIndex = STATUS_OPTIONS.findIndex((o) => o.value === value);
  const safeIndex = activeIndex >= 0 ? activeIndex : 0;
  const activeOpt = STATUS_OPTIONS[safeIndex];
  const translateClass =
    safeIndex === 0
      ? 'translate-x-0'
      : safeIndex === 1
        ? 'translate-x-full'
        : 'translate-x-[200%]';

  return (
    <div
      role="radiogroup"
      aria-label={`Status kehadiran ${nama}`}
      className="inline-flex items-center p-1 rounded-full bg-[var(--color-track)] border border-[var(--color-line)] w-[186px] select-none"
    >
      <div className="relative grid grid-cols-3 w-full">
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 left-0 w-1/3 rounded-full transition-[transform,background-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${translateClass} ${activeOpt.pillClass}`}
        />
        {STATUS_OPTIONS.map((opt) => {
          const selected = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(opt.value)}
              className={`relative z-10 h-7 rounded-full text-[11px] font-bold tracking-tight transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${opt.focusRingClass} ${
                selected
                  ? activeOpt.activeTextClass
                  : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-heading)]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const PresensiView: React.FC<PresensiViewProps> = ({
  jamaah,
  dailySummaries,
  presensiDetail,
  isAdmin,
  canManagePresensi,
  saving,
  onSaveBatch,
  onLoadPresensiKelas,
}) => {
  const [selectedKelompok, setSelectedKelompok] = useState<string>('Caberawit');
  const [selectedKelas, setSelectedKelas] = useState<string>('Caberawit A');
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayJakarta());
  const [jenisKegiatan, setJenisKegiatan] = useState('');
  const [pemateri, setPemateri] = useState('');
  const [jurnal, setJurnal] = useState('');
  const [kendala, setKendala] = useState('');
  const [materi, setMateri] = useState<MateriCaberawit>({ ...EMPTY_MATERI });
  const [drafts, setDrafts] = useState<Record<string, DraftEntry>>({});
  const [classRecords, setClassRecords] = useState<PresensiRecord[]>([]);
  const [loadingClassRecords, setLoadingClassRecords] = useState(false);

  const isCaberawit = selectedKelompok === 'Caberawit';
  const hasClasses = selectedKelompok === 'Caberawit' || selectedKelompok === 'ASAD';
  const dayLabel = computeDayName(selectedDate);

  const handleSelectKelompok = (kel: string) => {
    setSelectedKelompok(kel);
    if (kel === 'ASAD') {
      setSelectedKelas(ASAD_CLASSES[0]);
    } else if (kel === 'Caberawit') {
      setSelectedKelas(CABERAWIT_CLASSES[0]);
    } else {
      setSelectedKelas('Umum');
    }
  };

  const filteredJamaah = useMemo(
    () => filterJamaahForClass(jamaah, selectedKelompok, selectedKelas),
    [jamaah, selectedKelompok, selectedKelas]
  );

  // Untuk operator Presensi (bukan Admin), muat presensi kelas/tanggal aktif dari server agar edit tidak menimpa status lama
  useEffect(() => {
    if (isAdmin || !canManagePresensi || !onLoadPresensiKelas) {
      setClassRecords([]);
      setLoadingClassRecords(false);
      return;
    }
    let cancelled = false;
    setLoadingClassRecords(true);
    void onLoadPresensiKelas(
      selectedKelompok,
      hasClasses ? selectedKelas : 'Umum',
      selectedDate
    )
      .then((records) => {
        if (!cancelled) {
          setClassRecords(records);
          setLoadingClassRecords(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setClassRecords([]);
          setLoadingClassRecords(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isAdmin, canManagePresensi, onLoadPresensiKelas, selectedKelompok, selectedKelas, selectedDate, hasClasses]);

  const effectiveRecords = isAdmin
    ? presensiDetail
    : canManagePresensi
      ? classRecords
      : [];

  // Sinkronisasi draft dari data detail admin/operator (atau ringkasan jurnal non-sensitif)
  useEffect(() => {
    const nextDrafts: Record<string, DraftEntry> = {};
    let nextJenis = '';
    let nextPemateri = '';
    let nextJurnal = '';
    let nextKendala = '';
    let nextMateri: MateriCaberawit = { ...EMPTY_MATERI };

    if (canManagePresensi && effectiveRecords.length > 0) {
      effectiveRecords.forEach((p) => {
        const pKel = (p.Kelompok || '').trim().toLowerCase();
        const pKls = (p.Kelas || 'Umum').trim().toLowerCase();
        const pTgl = normalizeDateStr(p.Tanggal);
        const matchKelas = hasClasses
          ? pKls === selectedKelas.trim().toLowerCase()
          : true;

        if (
          pKel === selectedKelompok.trim().toLowerCase() &&
          matchKelas &&
          pTgl === selectedDate
        ) {
          const namaKey = (p.NamaJamaah || '').trim().toLowerCase();
          nextDrafts[namaKey] = {
            status: p.StatusPresensi || 'Hadir',
            keterangan: p.Keterangan || '',
            karakter29: p.Karakter29 || 'Belum',
          };
          if (p.JenisKegiatan) nextJenis = p.JenisKegiatan;
          if (p.Pemateri) nextPemateri = p.Pemateri;
          if (p.Jurnal) nextJurnal = p.Jurnal;
          if (p.Kendala) nextKendala = p.Kendala;
          if (p.MateriCaberawit) nextMateri = parseMateriCaberawit(p.MateriCaberawit);
        }
      });
    } else {
      const summary = dailySummaries.find((s) => {
        const matchKel = s.kelompok.trim().toLowerCase() === selectedKelompok.trim().toLowerCase();
        const matchKls = hasClasses
          ? s.kelas.trim().toLowerCase() === selectedKelas.trim().toLowerCase()
          : true;
        return matchKel && matchKls && normalizeDateStr(s.tanggal) === selectedDate;
      });
      if (summary) {
        nextJenis = summary.jenisKegiatan !== 'Pengajian Rutin' ? summary.jenisKegiatan : '';
        nextPemateri = summary.pemateri !== '-' ? summary.pemateri : '';
        nextJurnal = summary.jurnal !== '-' ? summary.jurnal : '';
        nextKendala = summary.kendala !== '-' ? summary.kendala : '';
        if (summary.materiCaberawit) nextMateri = parseMateriCaberawit(summary.materiCaberawit);
      }
    }

    setDrafts(nextDrafts);
    setJenisKegiatan(nextJenis);
    setPemateri(nextPemateri);
    setJurnal(nextJurnal);
    setKendala(nextKendala);
    setMateri(nextMateri);
  }, [canManagePresensi, effectiveRecords, dailySummaries, selectedKelompok, selectedKelas, selectedDate, hasClasses]);

  const savedStats = useMemo(() => {
    const summary = dailySummaries.find((s) => {
      const matchKel = s.kelompok.trim().toLowerCase() === selectedKelompok.trim().toLowerCase();
      const matchKls = hasClasses
        ? s.kelas.trim().toLowerCase() === selectedKelas.trim().toLowerCase()
        : true;
      return matchKel && matchKls && normalizeDateStr(s.tanggal) === selectedDate;
    });
    return {
      hadir: summary?.hadir ?? 0,
      izin: summary?.izin ?? 0,
      alfa: summary?.alfa ?? 0,
    };
  }, [dailySummaries, selectedKelompok, selectedKelas, selectedDate, hasClasses]);

  const savedKeysForDate = useMemo(() => {
    const set = new Set<string>();
    if (!canManagePresensi) return set;
    effectiveRecords.forEach((p) => {
      const pKel = (p.Kelompok || '').trim().toLowerCase();
      const pKls = (p.Kelas || 'Umum').trim().toLowerCase();
      const matchKelas = hasClasses
        ? pKls === selectedKelas.trim().toLowerCase()
        : true;
      if (
        pKel === selectedKelompok.trim().toLowerCase() &&
        matchKelas &&
        normalizeDateStr(p.Tanggal) === selectedDate
      ) {
        set.add((p.NamaJamaah || '').trim().toLowerCase());
      }
    });
    return set;
  }, [canManagePresensi, effectiveRecords, selectedKelompok, selectedKelas, selectedDate, hasClasses]);

  const updateMemberDraft = (namaKey: string, patch: Partial<DraftEntry>) => {
    if (!canManagePresensi) return;
    setDrafts((prev) => {
      const current: DraftEntry = prev[namaKey] || {
        status: 'Hadir',
        keterangan: '',
        karakter29: 'Belum',
      };
      const updated: DraftEntry = { ...current, ...patch };
      if (patch.status && patch.status !== 'Izin') {
        updated.keterangan = '';
      }
      return { ...prev, [namaKey]: updated };
    });
  };

  const handleSubmit = async () => {
    if (!canManagePresensi || loadingClassRecords || filteredJamaah.length === 0) return;

    const jurnalText = isCaberawit
      ? `Akhlak: ${materi.akhlak || '-'} | Tilawati: ${materi.tilawati || '-'} | Bacaan: ${materi.bacaan || '-'}`
      : jurnal;

    const records = filteredJamaah.map((j) => {
      const namaKey = (j.Nama || '').trim().toLowerCase();
      const d: DraftEntry = drafts[namaKey] || {
        status: 'Hadir',
        keterangan: '',
        karakter29: 'Belum',
      };
      return {
        kelompok: selectedKelompok,
        kelas: hasClasses ? selectedKelas : 'Umum',
        tanggal: selectedDate,
        hari: dayLabel,
        nama: j.Nama,
        status: d.status,
        keterangan: d.status === 'Izin' ? d.keterangan : '',
        karakter29: isCaberawit ? d.karakter29 : 'Belum',
        jenisKegiatan,
        pemateri,
        jurnal: jurnalText,
        materiCaberawit: isCaberawit ? JSON.stringify(materi) : '',
        kendala,
      };
    });

    const ok = await onSaveBatch(records);
    if (ok && !isAdmin && onLoadPresensiKelas) {
      const updated = await onLoadPresensiKelas(
        selectedKelompok,
        hasClasses ? selectedKelas : 'Umum',
        selectedDate
      );
      setClassRecords(updated);
    }
  };

  const displayTitle = hasClasses
    ? `${selectedKelompok} (${selectedKelas})`
    : selectedKelompok;

  return (
    <div className={`space-y-5 ${canManagePresensi ? 'pb-24' : ''}`}>
      {/* Segmented Kelompok Selector */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1 p-1 bg-[var(--color-track)] rounded-lg overflow-x-auto no-scrollbar">
          {KELOMPOK_LIST.map((kel) => (
            <button
              key={kel}
              type="button"
              onClick={() => handleSelectKelompok(kel)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 transition-colors duration-150 ${
                selectedKelompok === kel
                  ? 'bg-[var(--color-accent)] text-white'
                  : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-heading)] hover:bg-[var(--color-surface)]/70'
              }`}
            >
              {kel}
            </button>
          ))}
        </div>

        {hasClasses && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(selectedKelompok === 'ASAD' ? ASAD_CLASSES : CABERAWIT_CLASSES).map((cls) => (
              <button
                key={cls}
                type="button"
                onClick={() => setSelectedKelas(cls)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  selectedKelas === cls
                    ? 'bg-[#0e7490] text-white border-[#0e7490]'
                    : 'bg-[var(--color-surface)] text-[var(--color-ink-secondary)] border-[var(--color-line)] hover:border-[var(--color-teal)]/60 hover:text-[var(--color-teal)]'
                }`}
              >
                {cls}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Summary Strip */}
      <section className="bg-[#0a3b2c] dark:bg-[#0e3026] border border-transparent dark:border-[#1f4d3e] rounded-xl p-5 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/15">
          <h2 className="text-sm font-semibold text-white">
            Ringkasan Presensi &middot;{' '}
            <span className="text-[var(--color-gold)]">{displayTitle}</span> &middot;{' '}
            <span className="font-mono tabular-nums font-medium text-[#cde2d8]">
              {selectedDate}
            </span>
          </h2>
          <span className="text-xs font-medium text-[#b5d6c7] tabular-nums">
            {filteredJamaah.length} jamaah aktif
          </span>
        </div>

        <div className="grid grid-cols-3 divide-x divide-white/15 pt-4 text-center">
          <div>
            <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-emerald-300">
              {savedStats.hadir}
            </p>
            <p className="text-xs font-medium text-white/80 mt-1">Hadir</p>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[var(--color-gold)]">
              {savedStats.izin}
            </p>
            <p className="text-xs font-medium text-white/80 mt-1">Izin</p>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-rose-300">
              {savedStats.alfa}
            </p>
            <p className="text-xs font-medium text-white/80 mt-1">Alfa</p>
          </div>
        </div>
      </section>

      {/* Presensi Workspace */}
      <section className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xl overflow-hidden">
        <div className="p-5 border-b border-[var(--color-line)] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-[var(--color-heading)]">
              Presensi: {displayTitle}
            </h3>
            <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
              {canManagePresensi
                ? loadingClassRecords
                  ? 'Memuat catatan presensi tersimpan...'
                  : 'Pilih tanggal, jenis kegiatan, lalu tandai status kehadiran.'
                : 'Daftar peserta aktif dan ringkasan materi pada tanggal ini.'}
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                Tanggal
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="h-9 px-3 text-xs font-mono border border-[var(--color-line-strong)] rounded-lg bg-[var(--color-surface-muted)] text-[var(--color-ink)] focus-visible:outline-none focus-visible:bg-[var(--color-surface)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]/25 focus-visible:border-[var(--color-accent)]"
              />
            </div>

            <div className="w-24">
              <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                Hari
              </label>
              <input
                type="text"
                readOnly
                value={dayLabel}
                className="w-full h-9 px-3 text-xs text-center font-semibold border border-[var(--color-line)] bg-[var(--color-track)] text-[var(--color-heading)] rounded-lg"
              />
            </div>

            <div className="w-full sm:w-56">
              <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                Jenis Pengajian / Kegiatan
              </label>
              <input
                type="text"
                value={jenisKegiatan}
                onChange={(e) => setJenisKegiatan(e.target.value)}
                disabled={!canManagePresensi}
                placeholder="Misal: Rutin / Kajian Kitab"
                className="w-full h-9 px-3 text-xs border border-[var(--color-line-strong)] rounded-lg bg-[var(--color-surface-muted)] text-[var(--color-ink)] focus-visible:bg-[var(--color-surface)] disabled:bg-[var(--color-surface-disabled)] disabled:text-[var(--color-ink-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]/25 focus-visible:border-[var(--color-accent)]"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[var(--color-thead)] border-b border-[var(--color-thead-border)] text-xs font-bold text-[var(--color-heading)] whitespace-nowrap">
              <tr>
                <th className="px-4 py-3 text-center w-12">No</th>
                <th className="px-4 py-3">Nama Jamaah</th>
                {canManagePresensi && (
                  <>
                    <th className="px-4 py-3 text-center w-[212px]">Status Kehadiran</th>
                    {isCaberawit && (
                      <th className="px-3 py-3 text-center w-32 text-[var(--color-teal)]">29 Karakter</th>
                    )}
                    <th className="px-4 py-3 min-w-[200px]">Keterangan Izin</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-line)]/80">
              {filteredJamaah.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManagePresensi ? (isCaberawit ? 5 : 4) : 2}
                    className="px-4 py-10 text-center text-sm text-[var(--color-ink-muted)]"
                  >
                    Belum ada jamaah aktif yang terdaftar di {displayTitle}.
                  </td>
                </tr>
              ) : (
                filteredJamaah.map((j, idx) => {
                  const namaKey = (j.Nama || '').trim().toLowerCase();
                  const entry: DraftEntry = drafts[namaKey] || {
                    status: 'Hadir',
                    keterangan: '',
                    karakter29: 'Belum',
                  };
                  const isSaved = savedKeysForDate.has(namaKey);

                  return (
                    <tr
                      key={makeUniqueKey('prs', j.ID, idx, j.Nama)}
                      className="hover:bg-[var(--color-row-hover)] transition-colors duration-150"
                    >
                      <td className="px-4 py-3 text-center text-xs font-mono tabular-nums text-[var(--color-ink-muted)]">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[var(--color-ink)] whitespace-nowrap">
                        {j.Nama}
                        {isSaved && (
                          <span className="ml-2 text-xs font-semibold text-[var(--color-teal)]">
                            &middot; Tersimpan
                          </span>
                        )}
                      </td>

                      {canManagePresensi && (
                        <>
                          <td className="px-4 py-2.5 text-center">
                            <StatusSegmentedControl
                              nama={j.Nama}
                              value={entry.status}
                              onChange={(status) => updateMemberDraft(namaKey, { status })}
                            />
                          </td>
                          {isCaberawit && (
                            <td className="px-3 py-3 text-center">
                              <select
                                value={entry.karakter29}
                                onChange={(e) =>
                                  updateMemberDraft(namaKey, {
                                    karakter29: e.target.value === 'Sudah' ? 'Sudah' : 'Belum',
                                  })
                                }
                                className={`h-8 px-2 text-xs font-semibold border rounded-lg bg-[var(--color-surface)] ${
                                  entry.karakter29 === 'Sudah'
                                    ? 'border-[#b7dcc6] dark:border-emerald-700 text-[var(--color-accent-text)]'
                                    : 'border-[var(--color-line-strong)] text-[var(--color-ink-secondary)]'
                                }`}
                              >
                                <option value="Belum">Belum</option>
                                <option value="Sudah">Sudah</option>
                              </select>
                            </td>
                          )}
                          <td className="px-4 py-3">
                            <input
                              type="text"
                              value={entry.keterangan}
                              disabled={entry.status !== 'Izin'}
                              onChange={(e) =>
                                updateMemberDraft(namaKey, { keterangan: e.target.value })
                              }
                              placeholder={entry.status === 'Izin' ? 'Alasan izin...' : '-'}
                              className={`w-full h-8 px-2.5 text-xs border rounded-lg bg-[var(--color-surface)] text-[var(--color-ink)] disabled:bg-[var(--color-surface-subtle)] disabled:text-[var(--color-ink-muted)]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/20 focus-visible:border-amber-600 transition-colors duration-150 ${
                                entry.status === 'Izin'
                                  ? 'border-amber-600/70 dark:border-amber-400/60'
                                  : 'border-[var(--color-line-strong)]'
                              }`}
                            />
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Jurnal & Capaian Materi */}
        <div className="p-5 border-t border-[var(--color-line)] bg-[var(--color-surface-muted)] space-y-4">
          <h3 className="text-sm font-bold text-[var(--color-heading)]">
            Jurnal &amp; Capaian Materi
          </h3>

          <div>
            <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
              Nama Pemateri / Pengajar
            </label>
            <input
              type="text"
              value={pemateri}
              onChange={(e) => setPemateri(e.target.value)}
              disabled={!canManagePresensi}
              placeholder="Nama ustaz atau pengajar..."
              className="w-full h-10 px-3 text-sm border border-[var(--color-line-strong)] rounded-lg bg-[var(--color-surface)] text-[var(--color-ink)] disabled:bg-[var(--color-surface-disabled)] disabled:text-[var(--color-ink-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]/25 focus-visible:border-[var(--color-accent)]"
            />
          </div>

          {isCaberawit ? (
            <div className="pt-2 space-y-3">
              <p className="text-xs font-bold text-[var(--color-teal)]">
                Rincian Capaian Materi Khusus Caberawit
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {MATERI_FIELDS.map((field) => (
                  <div key={field.key}>
                    <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                      {field.label}
                    </label>
                    <input
                      type="text"
                      value={materi[field.key]}
                      onChange={(e) =>
                        setMateri((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      disabled={!canManagePresensi}
                      className="w-full h-9 px-3 text-xs border border-[var(--color-line-strong)] rounded-lg bg-[var(--color-surface)] text-[var(--color-ink)] disabled:bg-[var(--color-surface-disabled)] disabled:text-[var(--color-ink-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-teal)]/25 focus-visible:border-[var(--color-teal)]"
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                Capaian Materi / Jurnal Pengajian
              </label>
              <input
                type="text"
                value={jurnal}
                onChange={(e) => setJurnal(e.target.value)}
                disabled={!canManagePresensi}
                placeholder="Misal: Kajian Kitab Bab Thaharah Hal 12..."
                className="w-full h-10 px-3 text-sm border border-[var(--color-line-strong)] rounded-lg bg-[var(--color-surface)] text-[var(--color-ink)] disabled:bg-[var(--color-surface-disabled)] disabled:text-[var(--color-ink-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]/25 focus-visible:border-[var(--color-accent)]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
              Kendala KBM / Catatan Tambahan
            </label>
            <textarea
              rows={2}
              value={kendala}
              onChange={(e) => setKendala(e.target.value)}
              disabled={!canManagePresensi}
              placeholder="Catatan atau kendala selama KBM..."
              className="w-full p-3 text-sm border border-[var(--color-line-strong)] rounded-lg bg-[var(--color-surface)] text-[var(--color-ink)] disabled:bg-[var(--color-surface-disabled)] disabled:text-[var(--color-ink-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]/25 focus-visible:border-[var(--color-accent)]"
            />
          </div>

        </div>
      </section>

      {canManagePresensi && (
        <div className="no-print fixed bottom-5 right-5 sm:bottom-7 sm:right-7 z-40 pb-safe">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving || loadingClassRecords || filteredJamaah.length === 0}
            aria-label={`Simpan Presensi dan Jurnal ${displayTitle}`}
            className="inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-bold text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] active:scale-[0.98] rounded-full shadow-lg shadow-[#0a3b2c]/35 dark:shadow-black/55 ring-1 ring-white/15 transition-all duration-150 disabled:opacity-55 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-canvas)]"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[var(--color-gold)]" />
                <span>Menyimpan...</span>
              </>
            ) : loadingClassRecords ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[var(--color-gold)]" />
                <span>Memuat Draft...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4 text-[var(--color-gold)]" />
                <span>Simpan Presensi</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};
