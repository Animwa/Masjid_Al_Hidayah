export type ViewKey =
  | 'beranda'
  | 'pengurus'
  | 'inventaris'
  | 'jamaah'
  | 'kelompok'
  | 'monitoring'
  | 'jurnal-rekap'
  | 'rekapitulasi'
  | 'riwayat-admin';

export type UserRole = 'access' | 'presensi' | 'admin';

export interface AdminProfile {
  nama: string;
  role: string;
  createdAt?: string;
}

export interface AuthSession {
  role: UserRole;
  accessToken: string;
  presensiToken: string | null;
  adminToken: string | null;
  admin: AdminProfile | null;
  operatorName: string | null;
}

export interface PengurusItem {
  ID: string;
  Nama: string;
  Jabatan: string;
  NoHP: string;
  Status: string;
}

export interface InventarisItem {
  ID: string;
  NamaBarang: string;
  Jumlah: string | number;
  Kondisi: string;
  TanggalMasuk: string;
  Keterangan: string;
}

export interface JamaahItem {
  ID: string;
  Nama: string;
  TanggalLahir: string;
  Kelompok: string;
  Kelas: string;
  Gender: string;
  Alamat: string;
  Status: string;
}

export interface KegiatanItem {
  ID: string;
  Hari: string;
  Tanggal: string;
  Jam: string;
  Kegiatan: string;
  Pemateri: string;
  Keterangan: string;
}

export interface MateriCaberawit {
  akhlak: string;
  tilawati: string;
  bacaan: string;
  tajwid: string;
  maknaQuran: string;
  maknaHadist: string;
  hafalanDalil: string;
  hafalanSurat: string;
  hafalanDoa: string;
  bcm: string;
  praktek: string;
}

export interface PresensiRecord {
  ID: string;
  Kelompok: string;
  Kelas: string;
  Tanggal: string;
  Hari: string;
  NamaJamaah: string;
  StatusPresensi: 'Hadir' | 'Izin' | 'Alfa';
  Keterangan: string;
  Karakter29: 'Sudah' | 'Belum';
  JenisKegiatan: string;
  Pemateri: string;
  Jurnal: string;
  Kendala: string;
  MateriCaberawit: string;
  Admin: string;
  Timestamp: string;
}

export interface DailySummary {
  kelompok: string;
  kelas: string;
  tanggal: string;
  hari: string;
  jenisKegiatan: string;
  pemateri: string;
  jurnal: string;
  kendala: string;
  materiCaberawit: string;
  hadir: number;
  izin: number;
  alfa: number;
}

export interface MonitoringSummary {
  namaKey: string;
  hadir: number;
  izin: number;
  alfa: number;
  hadirAsad: boolean;
  karakterSudah: number;
  karakterTotal: number;
}

export interface OperationalData {
  pengurus: PengurusItem[];
  inventaris: InventarisItem[];
  jamaah: JamaahItem[];
  kegiatan: KegiatanItem[];
  dailySummaries: DailySummary[];
  monitoringSummaries: MonitoringSummary[];
  attendanceKeys: string[];
}

export interface ApiResult<T = Record<string, unknown>> {
  success: boolean;
  code?: string;
  message?: string;
  remainingAttempts?: number;
  retryAfterSeconds?: number;
  role?: UserRole;
  accessToken?: string;
  presensiToken?: string;
  adminToken?: string;
  operator?: AdminProfile;
  admin?: AdminProfile;
  isAdmin?: boolean;
  data?: T;
  pengurus?: PengurusItem[];
  inventaris?: InventarisItem[];
  jamaah?: JamaahItem[];
  kegiatan?: KegiatanItem[];
  dailySummaries?: DailySummary[];
  monitoringSummaries?: MonitoringSummary[];
  attendanceKeys?: string[];
  presensi?: PresensiRecord[];
}

export interface ClassConfig {
  kelompok: string;
  kelas: string;
  title: string;
}
