import React, { useMemo, useState } from 'react';
import { UserPlus, Pencil, Trash2, Search } from 'lucide-react';
import { JamaahItem } from '../../types';
import { calculateAge, makeUniqueKey, normalizeDateStr } from '../../utils/format';

interface JamaahViewProps {
  jamaah: JamaahItem[];
  isAdmin: boolean;
  onAdd: () => void;
  onEdit: (item: JamaahItem) => void;
  onDelete: (id: string) => void;
}

const FILTER_OPTIONS = [
  'Semua',
  'Caberawit',
  'Pra Remaja',
  'Remaja',
  'Muda-Mudi',
  'Bapak-Bapak',
  'Ibu-Ibu',
];

const GENDER_OPTIONS = ['Semua', 'Laki-Laki', 'Perempuan'] as const;

export const JamaahView: React.FC<JamaahViewProps> = ({
  jamaah,
  isAdmin,
  onAdd,
  onEdit,
  onDelete,
}) => {
  const [search, setSearch] = useState('');
  const [kelompokFilter, setKelompokFilter] = useState('Semua');
  const [genderFilter, setGenderFilter] = useState<(typeof GENDER_OPTIONS)[number]>('Semua');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jamaah.filter((j) => {
      if (kelompokFilter !== 'Semua' && (j.Kelompok || '').trim() !== kelompokFilter) {
        return false;
      }
      if (genderFilter !== 'Semua') {
        const jGender = (j.Gender || '').trim().toLowerCase();
        if (genderFilter === 'Laki-Laki' && jGender !== 'laki-laki' && jGender !== 'l') {
          return false;
        }
        if (genderFilter === 'Perempuan' && jGender !== 'perempuan' && jGender !== 'p') {
          return false;
        }
      }
      if (!q) return true;
      return (
        (j.Nama || '').toLowerCase().includes(q) ||
        (j.ID || '').toLowerCase().includes(q) ||
        (j.Alamat || '').toLowerCase().includes(q) ||
        (j.Kelas || '').toLowerCase().includes(q)
      );
    });
  }, [jamaah, search, kelompokFilter, genderFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[var(--color-line)]">
        <div>
          <h2 className="text-xl font-bold text-[var(--color-heading)] tracking-tight">
            Database Jamaah
          </h2>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Menampilkan{' '}
            <span className="font-mono tabular-nums font-bold text-[var(--color-accent-text)]">
              {filtered.length}
            </span>{' '}
            dari{' '}
            <span className="font-mono tabular-nums font-bold text-[var(--color-heading)]">
              {jamaah.length}
            </span>{' '}
            jamaah terdaftar.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4 text-[var(--color-gold)]" />
            <span>Tambah Jamaah</span>
          </button>
        )}
      </div>

      {/* Filter Navbar */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xl p-3.5 space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[var(--color-accent-text)]/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, ID, alamat, atau kelas..."
              className="w-full h-9 pl-9 pr-3 text-sm bg-[var(--color-surface-muted)] border border-[var(--color-line-strong)] rounded-lg text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)]/70 focus-visible:outline-none focus-visible:bg-[var(--color-surface)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]/25 focus-visible:border-[var(--color-accent)] transition-colors duration-150"
            />
          </div>

          <div
            role="group"
            aria-label="Filter gender"
            className="flex items-center gap-1 p-1 bg-[var(--color-track)] rounded-lg self-start md:self-auto"
          >
            {GENDER_OPTIONS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGenderFilter(g)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  genderFilter === g
                    ? g === 'Perempuan'
                      ? 'bg-[#0e7490] text-white'
                      : g === 'Laki-Laki'
                        ? 'bg-[var(--color-accent)] text-white'
                        : 'bg-[#0a3b2c] text-white dark:bg-[#1e5c48]'
                    : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-heading)] hover:bg-[var(--color-surface)]/70'
                }`}
              >
                {g === 'Semua' ? 'Semua Gender' : g}
              </button>
            ))}
          </div>
        </div>

        <div
          role="group"
          aria-label="Filter kelompok usia"
          className="flex items-center gap-1 p-1 bg-[var(--color-track)] rounded-lg overflow-x-auto no-scrollbar"
        >
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setKelompokFilter(opt)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 transition-colors duration-150 ${
                kelompokFilter === opt
                  ? 'bg-[var(--color-accent)] text-white'
                  : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-heading)] hover:bg-[var(--color-surface)]/70'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[var(--color-thead)] border-b border-[var(--color-thead-border)] text-xs font-bold text-[var(--color-heading)] whitespace-nowrap">
              <tr>
                <th className="px-4 py-3 text-center w-12">No</th>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">Tanggal Lahir / Umur</th>
                <th className="px-4 py-3">Kelompok</th>
                <th className="px-4 py-3">Kelas</th>
                <th className="px-4 py-3">Gender</th>
                <th className="px-4 py-3">Alamat</th>
                <th className="px-4 py-3">Status</th>
                {isAdmin && <th className="px-4 py-3 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-line)]/80">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 10 : 9}
                    className="px-4 py-10 text-center text-sm text-[var(--color-ink-muted)]"
                  >
                    Tidak ada data jamaah yang cocok dengan filter ini.
                  </td>
                </tr>
              ) : (
                filtered.map((item, idx) => {
                  const kelompok = (item.Kelompok || '-').trim();
                  const kelasDisplay = kelompok === 'Caberawit' ? item.Kelas || 'Caberawit A' : '-';
                  const isAktif = (item.Status || 'Aktif').toLowerCase() === 'aktif';
                  const jGender = (item.Gender || '').trim().toLowerCase();
                  const isPerempuan = jGender === 'perempuan' || jGender === 'p';
                  return (
                    <tr
                      key={makeUniqueKey('jmh', item.ID, idx, item.Nama || 'jamaah')}
                      className="hover:bg-[var(--color-row-hover)] transition-colors duration-150"
                    >
                      <td className="px-4 py-3 text-center text-xs font-mono tabular-nums text-[var(--color-ink-muted)]">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 text-xs font-mono tabular-nums text-[var(--color-ink-muted)] whitespace-nowrap">
                        {item.ID || '-'}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[var(--color-ink)] whitespace-nowrap">
                        {item.Nama || '-'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-[var(--color-ink-muted)] font-mono tabular-nums text-xs">
                        {normalizeDateStr(item.TanggalLahir) || '-'}
                        <span className="ml-2 font-sans font-semibold text-[var(--color-brass)]">
                          ({calculateAge(item.TanggalLahir)})
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-[var(--color-ink-secondary)] whitespace-nowrap">
                        {kelompok}
                      </td>
                      <td className="px-4 py-3 text-[var(--color-ink-muted)] whitespace-nowrap">
                        {kelasDisplay}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`text-xs font-bold ${
                            isPerempuan
                              ? 'text-[var(--color-teal)]'
                              : 'text-[var(--color-accent-text)]'
                          }`}
                        >
                          {item.Gender || '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[var(--color-ink-muted)] max-w-[220px] truncate">
                        {item.Alamat || '-'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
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
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEdit(item)}
                              aria-label={`Ubah ${item.Nama}`}
                              className="p-1.5 text-amber-700 hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-950/60 rounded-lg transition-colors duration-150"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete(item.ID)}
                              aria-label={`Hapus ${item.Nama}`}
                              className="p-1.5 text-rose-600 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/60 rounded-lg transition-colors duration-150"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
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
