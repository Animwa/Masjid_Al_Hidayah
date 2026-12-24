import { ClassConfig, JamaahItem, MateriCaberawit } from '../types';

export const KELOMPOK_LIST = [
  'ASAD',
  'Caberawit',
  'Pra Remaja',
  'Remaja',
  'Muda-Mudi',
  'Bapak-Bapak',
  'Ibu-Ibu',
] as const;

export const ASAD_CLASSES = [
  'Caberawit Laki-Laki',
  'Caberawit Perempuan',
  'Laki-Laki',
  'Perempuan',
] as const;

export const CABERAWIT_CLASSES = [
  'Caberawit A',
  'Caberawit B',
  'Caberawit C',
  'Caberawit D',
] as const;

export const CLASS_CONFIGS: ClassConfig[] = [
  { kelompok: 'ASAD', kelas: 'Caberawit Laki-Laki', title: 'ASAD - Caberawit Laki-Laki' },
  { kelompok: 'ASAD', kelas: 'Caberawit Perempuan', title: 'ASAD - Caberawit Perempuan' },
  { kelompok: 'ASAD', kelas: 'Laki-Laki', title: 'ASAD - Laki-Laki (Pra Remaja - Bapak)' },
  { kelompok: 'ASAD', kelas: 'Perempuan', title: 'ASAD - Perempuan (Pra Remaja - Ibu)' },
  { kelompok: 'Caberawit', kelas: 'Caberawit A', title: 'Caberawit - Caberawit A' },
  { kelompok: 'Caberawit', kelas: 'Caberawit B', title: 'Caberawit - Caberawit B' },
  { kelompok: 'Caberawit', kelas: 'Caberawit C', title: 'Caberawit - Caberawit C' },
  { kelompok: 'Caberawit', kelas: 'Caberawit D', title: 'Caberawit - Caberawit D' },
  { kelompok: 'Pra Remaja', kelas: 'Umum', title: 'Pra Remaja (SMP)' },
  { kelompok: 'Remaja', kelas: 'Umum', title: 'Remaja (SMA)' },
  { kelompok: 'Muda-Mudi', kelas: 'Umum', title: 'Muda-Mudi' },
  { kelompok: 'Bapak-Bapak', kelas: 'Umum', title: 'Bapak-Bapak' },
  { kelompok: 'Ibu-Ibu', kelas: 'Umum', title: 'Ibu-Ibu' },
];

export const EMPTY_MATERI: MateriCaberawit = {
  akhlak: '',
  tilawati: '',
  bacaan: '',
  tajwid: '',
  maknaQuran: '',
  maknaHadist: '',
  hafalanDalil: '',
  hafalanSurat: '',
  hafalanDoa: '',
  bcm: '',
  praktek: '',
};

const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export function getTodayJakarta(): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date());
}

export function getOneMonthAgoJakarta(): string {
  const today = getTodayJakarta();
  const [y, m, d] = today.split('-').map(Number);
  const targetYear = m === 1 ? y - 1 : y;
  const targetMonthIndex = m === 1 ? 11 : m - 2;
  const maxDayInTargetMonth = new Date(targetYear, targetMonthIndex + 1, 0).getDate();
  const clampedDay = Math.min(d, maxDayInTargetMonth);
  const mm = String(targetMonthIndex + 1).padStart(2, '0');
  const dd = String(clampedDay).padStart(2, '0');
  return `${targetYear}-${mm}-${dd}`;
}

export function normalizeDateStr(raw: string | undefined | null): string {
  if (!raw) return '';
  const s = String(raw).trim();
  const match = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) return `${match[1]}-${match[2]}-${match[3]}`;
  return s.split('T')[0].trim();
}

export function formatTimeClean(raw: string | undefined | null): string {
  if (!raw) return '-';
  const s = String(raw).trim();
  if (!s) return '-';
  if (s.includes('1899')) {
    const m = s.match(/(\d{1,2}):(\d{2})/);
    if (m) return `${m[1].padStart(2, '0')}:${m[2]}`;
  }
  return s.replace(/^[:;\s]+/, '') || '-';
}

export function computeDayName(dateStr: string): string {
  const normalized = normalizeDateStr(dateStr);
  const match = normalized.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return '-';
  const dt = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0);
  if (Number.isNaN(dt.getTime())) return '-';
  return DAYS_ID[dt.getDay()];
}

export function calculateAge(dobString: string): string {
  const normalized = normalizeDateStr(dobString);
  const match = normalized.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return '-';
  const dobYear = Number(match[1]);
  const dobMonth = Number(match[2]);
  const dobDay = Number(match[3]);
  const [nowYear, nowMonth, nowDay] = getTodayJakarta().split('-').map(Number);
  let age = nowYear - dobYear;
  if (nowMonth < dobMonth || (nowMonth === dobMonth && nowDay < dobDay)) {
    age -= 1;
  }
  return age >= 0 ? `${age} Thn` : '-';
}

export function parseMateriCaberawit(raw: string | undefined | null): MateriCaberawit {
  if (!raw) return { ...EMPTY_MATERI };
  try {
    const parsed = JSON.parse(raw) as Partial<MateriCaberawit>;
    return {
      akhlak: parsed.akhlak || '',
      tilawati: parsed.tilawati || '',
      bacaan: parsed.bacaan || '',
      tajwid: parsed.tajwid || '',
      maknaQuran: parsed.maknaQuran || '',
      maknaHadist: parsed.maknaHadist || '',
      hafalanDalil: parsed.hafalanDalil || '',
      hafalanSurat: parsed.hafalanSurat || '',
      hafalanDoa: parsed.hafalanDoa || '',
      bcm: parsed.bcm || '',
      praktek: parsed.praktek || '',
    };
  } catch {
    return { ...EMPTY_MATERI };
  }
}

export function filterJamaahForClass(
  jamaahList: JamaahItem[],
  kelompok: string,
  kelas: string
): JamaahItem[] {
  return jamaahList.filter((j) => {
    const isAktif = (j.Status || 'Aktif').trim().toLowerCase() === 'aktif';
    if (!isAktif) return false;
    const jKel = (j.Kelompok || '').trim();
    const jGender = (j.Gender || '').trim().toLowerCase();

    if (kelompok === 'ASAD') {
      if (kelas === 'Caberawit Laki-Laki') {
        return jKel === 'Caberawit' && jGender === 'laki-laki';
      }
      if (kelas === 'Caberawit Perempuan') {
        return jKel === 'Caberawit' && jGender === 'perempuan';
      }
      if (kelas === 'Laki-Laki') {
        return ['Pra Remaja', 'Remaja', 'Muda-Mudi', 'Bapak-Bapak'].includes(jKel) && jGender === 'laki-laki';
      }
      if (kelas === 'Perempuan') {
        return ['Pra Remaja', 'Remaja', 'Muda-Mudi', 'Ibu-Ibu'].includes(jKel) && jGender === 'perempuan';
      }
    }

    const matchKel = jKel.toLowerCase() === kelompok.trim().toLowerCase();
    if (kelompok === 'Caberawit') {
      return matchKel && (j.Kelas || '').trim().toLowerCase() === kelas.trim().toLowerCase();
    }
    return matchKel;
  });
}

export function filterJamaahByMonitoringOption(
  jamaahList: JamaahItem[],
  selectedFilter: string
): JamaahItem[] {
  return jamaahList.filter((j) => {
    const isAktif = (j.Status || 'Aktif').trim().toLowerCase() === 'aktif';
    if (!isAktif) return false;
    if (selectedFilter === 'Semua') return true;
    const jKel = (j.Kelompok || '').trim().toLowerCase();
    const jKls = (j.Kelas || '').trim().toLowerCase();
    const target = selectedFilter.toLowerCase();
    if (target === 'caberawit') return jKel === 'caberawit';
    if (target.startsWith('caberawit ')) return jKel === 'caberawit' && jKls === target;
    return jKel === target;
  });
}

export function makeUniqueKey(prefix: string, id: string | undefined, idx: number, fallback: string): string {
  const cleanId = (id || '').trim();
  if (cleanId) return `${prefix}-${cleanId}-${idx}`;
  return `${prefix}-${fallback}-${idx}`;
}
