import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { Modal } from '../UiPrimitives';
import { CABERAWIT_CLASSES, computeDayName, getTodayJakarta, normalizeDateStr } from '../../utils/format';
import { JamaahItem } from '../../types';

export type FormModalMode =
  | null
  | { type: 'Kegiatan' }
  | { type: 'Pengurus' }
  | { type: 'Inventaris' }
  | { type: 'Jamaah'; item?: JamaahItem | null };

interface FormModalProps {
  mode: FormModalMode;
  busy: boolean;
  onClose: () => void;
  onSubmit: (action: string, data: Record<string, unknown>) => Promise<boolean>;
}

export const FormModal: React.FC<FormModalProps> = ({
  mode,
  busy,
  onClose,
  onSubmit,
}) => {
  const [form, setForm] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!mode) return;
    if (mode.type === 'Kegiatan') {
      const today = getTodayJakarta();
      setForm({
        ID: '',
        Kegiatan: '',
        Tanggal: today,
        Hari: computeDayName(today),
        Jam: '',
        Pemateri: '',
        Keterangan: '',
      });
    } else if (mode.type === 'Pengurus') {
      setForm({ ID: '', Nama: '', Jabatan: '', NoHP: '', Status: 'Aktif' });
    } else if (mode.type === 'Inventaris') {
      setForm({
        ID: '',
        NamaBarang: '',
        Jumlah: '1',
        Kondisi: 'Baik',
        TanggalMasuk: getTodayJakarta(),
        Keterangan: '',
      });
    } else if (mode.type === 'Jamaah') {
      const j = mode.item;
      const kel = j?.Kelompok || 'Caberawit';
      setForm({
        ID: j?.ID || '',
        Nama: j?.Nama || '',
        TanggalLahir: normalizeDateStr(j?.TanggalLahir),
        Kelompok: kel,
        Kelas: kel === 'Caberawit' ? j?.Kelas || 'Caberawit A' : 'Umum',
        Gender: j?.Gender || 'Laki-Laki',
        Alamat: j?.Alamat || '',
        Status: j?.Status || 'Aktif',
      });
    }
  }, [mode]);

  if (!mode) return null;

  const title =
    mode.type === 'Kegiatan'
      ? 'Tambah Agenda Kegiatan Baru'
      : mode.type === 'Pengurus'
        ? 'Tambah Data Pengurus'
        : mode.type === 'Inventaris'
          ? 'Tambah Inventaris Barang'
          : mode.item
            ? 'Edit Data Jamaah'
            : 'Tambah Data Jamaah';

  const setField = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const action = `save_${mode.type.toLowerCase()}`;
    const payloadData: Record<string, unknown> = { ...form };
    if (mode.type === 'Jamaah' && payloadData.Kelompok !== 'Caberawit') {
      payloadData.Kelas = 'Umum';
    }
    const ok = await onSubmit(action, { data: payloadData });
    if (ok) onClose();
  };

  const inputClass =
    'w-full h-10 px-3 text-sm border border-[var(--color-line-strong)] rounded-lg bg-[var(--color-surface-muted)] text-[var(--color-ink)] focus-visible:outline-none focus-visible:bg-[var(--color-surface)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]/25 focus-visible:border-[var(--color-accent)] transition-colors duration-150';

  return (
    <Modal open={!!mode} title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {mode.type === 'Kegiatan' && (
          <>
            <div>
              <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                Nama Kegiatan
              </label>
              <input
                type="text"
                required
                value={form.Kegiatan || ''}
                onChange={(e) => setField('Kegiatan', e.target.value)}
                placeholder="Misal: Pengajian Rutin"
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                  Tanggal
                </label>
                <input
                  type="date"
                  required
                  value={form.Tanggal || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      Tanggal: val,
                      Hari: computeDayName(val),
                    }));
                  }}
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                  Hari
                </label>
                <input
                  type="text"
                  readOnly
                  value={form.Hari || ''}
                  className="w-full h-10 px-3 text-sm border border-[var(--color-line)] bg-[var(--color-surface-subtle)] text-[var(--color-ink-secondary)] rounded-lg font-medium"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                Jam / Waktu
              </label>
              <input
                type="text"
                required
                value={form.Jam || ''}
                onChange={(e) => setField('Jam', e.target.value)}
                placeholder="Misal: 19:30 - Selesai"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                Pemateri / Pengajar
              </label>
              <input
                type="text"
                value={form.Pemateri || ''}
                onChange={(e) => setField('Pemateri', e.target.value)}
                placeholder="Nama ustaz / penceramah"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                Keterangan / Lokasi
              </label>
              <textarea
                rows={2}
                value={form.Keterangan || ''}
                onChange={(e) => setField('Keterangan', e.target.value)}
                placeholder="Catatan lokasi atau perlengkapan"
                className="w-full p-3 text-sm border border-[var(--color-line-strong)] rounded-lg bg-[var(--color-surface-muted)] text-[var(--color-ink)] focus-visible:outline-none focus-visible:bg-[var(--color-surface)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]/25 focus-visible:border-[var(--color-accent)] transition-colors duration-150"
              />
            </div>
          </>
        )}

        {mode.type === 'Pengurus' && (
          <>
            <div>
              <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={form.Nama || ''}
                onChange={(e) => setField('Nama', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                Jabatan
              </label>
              <input
                type="text"
                required
                value={form.Jabatan || ''}
                onChange={(e) => setField('Jabatan', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                No. HP
              </label>
              <input
                type="text"
                value={form.NoHP || ''}
                onChange={(e) => setField('NoHP', e.target.value)}
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                Status
              </label>
              <select
                value={form.Status || 'Aktif'}
                onChange={(e) => setField('Status', e.target.value)}
                className={inputClass}
              >
                <option value="Aktif">Aktif</option>
                <option value="Non-Aktif">Non-Aktif</option>
              </select>
            </div>
          </>
        )}

        {mode.type === 'Inventaris' && (
          <>
            <div>
              <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                Nama Barang
              </label>
              <input
                type="text"
                required
                value={form.NamaBarang || ''}
                onChange={(e) => setField('NamaBarang', e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                  Jumlah
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.Jumlah || '1'}
                  onChange={(e) => setField('Jumlah', e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                  Kondisi
                </label>
                <select
                  value={form.Kondisi || 'Baik'}
                  onChange={(e) => setField('Kondisi', e.target.value)}
                  className={inputClass}
                >
                  <option value="Baik">Baik</option>
                  <option value="Rusak Ringan">Rusak Ringan</option>
                  <option value="Rusak Berat">Rusak Berat</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                Tanggal Masuk
              </label>
              <input
                type="date"
                value={form.TanggalMasuk || ''}
                onChange={(e) => setField('TanggalMasuk', e.target.value)}
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                Keterangan
              </label>
              <textarea
                rows={2}
                value={form.Keterangan || ''}
                onChange={(e) => setField('Keterangan', e.target.value)}
                className="w-full p-3 text-sm border border-[var(--color-line-strong)] rounded-lg bg-[var(--color-surface-muted)] text-[var(--color-ink)] focus-visible:outline-none focus-visible:bg-[var(--color-surface)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]/25 focus-visible:border-[var(--color-accent)] transition-colors duration-150"
              />
            </div>
          </>
        )}

        {mode.type === 'Jamaah' && (
          <>
            <div>
              <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={form.Nama || ''}
                onChange={(e) => setField('Nama', e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                  Tanggal Lahir
                </label>
                <input
                  type="date"
                  required
                  value={form.TanggalLahir || ''}
                  onChange={(e) => setField('TanggalLahir', e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                  Gender
                </label>
                <select
                  value={form.Gender || 'Laki-Laki'}
                  onChange={(e) => setField('Gender', e.target.value)}
                  className={inputClass}
                >
                  <option value="Laki-Laki">Laki-Laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                  Kelompok Usia
                </label>
                <select
                  value={form.Kelompok || 'Caberawit'}
                  onChange={(e) => {
                    const nextKel = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      Kelompok: nextKel,
                      Kelas: nextKel === 'Caberawit' ? prev.Kelas && prev.Kelas !== 'Umum' ? prev.Kelas : 'Caberawit A' : 'Umum',
                    }));
                  }}
                  className={inputClass}
                >
                  <option value="Caberawit">Caberawit (SD)</option>
                  <option value="Pra Remaja">Pra Remaja (SMP)</option>
                  <option value="Remaja">Remaja (SMA)</option>
                  <option value="Muda-Mudi">Muda-Mudi</option>
                  <option value="Bapak-Bapak">Bapak-Bapak</option>
                  <option value="Ibu-Ibu">Ibu-Ibu</option>
                </select>
              </div>
              {form.Kelompok === 'Caberawit' && (
                <div>
                  <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                    Kelas
                  </label>
                  <select
                    value={form.Kelas || 'Caberawit A'}
                    onChange={(e) => setField('Kelas', e.target.value)}
                    className={inputClass}
                  >
                    {CABERAWIT_CLASSES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                Alamat
              </label>
              <textarea
                rows={2}
                value={form.Alamat || ''}
                onChange={(e) => setField('Alamat', e.target.value)}
                className="w-full p-3 text-sm border border-[var(--color-line-strong)] rounded-lg bg-[var(--color-surface-muted)] text-[var(--color-ink)] focus-visible:outline-none focus-visible:bg-[var(--color-surface)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]/25 focus-visible:border-[var(--color-accent)] transition-colors duration-150"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                Status
              </label>
              <select
                value={form.Status || 'Aktif'}
                onChange={(e) => setField('Status', e.target.value)}
                className={inputClass}
              >
                <option value="Aktif">Aktif</option>
                <option value="Pindah/Non-Aktif">Pindah/Non-Aktif</option>
              </select>
            </div>
          </>
        )}

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-[var(--color-line)]">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="px-4 py-2 text-sm font-medium text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] rounded-lg transition-colors duration-150 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-lg transition-colors duration-150 disabled:opacity-50"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Simpan</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

interface SilentVerifyModalProps {
  open: boolean;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onVerify: (pin: string) => Promise<void>;
}

export const SilentVerifyModal: React.FC<SilentVerifyModalProps> = ({
  open,
  busy,
  error,
  onClose,
  onVerify,
}) => {
  const [pin, setPin] = useState('');
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!open) {
      setPin('');
      setShow(false);
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim() || busy) return;
    await onVerify(pin.trim());
    setPin('');
  };

  return (
    <Modal open={open} title="Verifikasi Lanjutan" onClose={onClose} maxWidthClass="max-w-sm">
      <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
        <div>
          <label
            htmlFor="silent-pin"
            className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5"
          >
            Kode Verifikasi
          </label>
          <div className="relative">
            <input
              id="silent-pin"
              type={show ? 'text' : 'password'}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              disabled={busy}
              autoFocus
              autoComplete="new-password"
              className="w-full h-11 rounded-lg border border-[var(--color-line-strong)] bg-[var(--color-surface-muted)] pl-3 pr-10 text-sm font-mono text-[var(--color-ink)] focus-visible:outline-none focus-visible:bg-[var(--color-surface)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]/25 focus-visible:border-[var(--color-accent)]"
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              aria-label="Tampilkan atau sembunyikan kode"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
            >
              {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        {error && (
          <p className="text-xs text-rose-800 bg-rose-50 border border-rose-200 dark:text-rose-200 dark:bg-rose-950/60 dark:border-rose-700/60 rounded-lg px-3 py-2">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-subtle)] rounded-lg transition-colors duration-150"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={busy || !pin.trim()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] rounded-lg transition-colors duration-150 disabled:opacity-50"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Verifikasi</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
