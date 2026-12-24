import React, { useEffect, useRef, useState } from 'react';
import {
  Home,
  Users,
  Package,
  IdCard,
  ClipboardList,
  CheckSquare,
  BookOpen,
  LineChart,
  History,
  Menu,
  X,
  RefreshCw,
  LogOut,
  Sun,
  Moon,
} from 'lucide-react';
import { AuthSession, ViewKey } from '../types';
import { ThemeMode } from '../hooks/useTheme';

interface AppShellProps {
  session: AuthSession;
  activeView: ViewKey;
  loadingData: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSelectView: (view: ViewKey) => void;
  onRefresh: () => void;
  onLogout: () => void;
  onTriggerSilentVerify: () => void;
  children: React.ReactNode;
}

interface NavItem {
  key: ViewKey;
  label: string;
  icon: React.FC<{ className?: string }>;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'beranda', label: 'Beranda', icon: Home },
  { key: 'pengurus', label: 'Pengurus', icon: Users },
  { key: 'inventaris', label: 'Inventaris', icon: Package },
  { key: 'jamaah', label: 'Data Jamaah', icon: IdCard },
  { key: 'kelompok', label: 'Presensi Kelas', icon: ClipboardList },
  { key: 'monitoring', label: 'Monitoring', icon: CheckSquare },
  { key: 'jurnal-rekap', label: 'Rekap Jurnal', icon: BookOpen },
  { key: 'rekapitulasi', label: 'Statistik', icon: LineChart },
  { key: 'riwayat-admin', label: 'Riwayat Detail', icon: History, adminOnly: true },
];

const VIEW_TITLES: Record<ViewKey, string> = {
  beranda: 'Beranda',
  pengurus: 'Susunan Pengurus',
  inventaris: 'Inventaris Masjid',
  jamaah: 'Database Jamaah',
  kelompok: 'Presensi Kelas Usia',
  monitoring: 'Monitoring Kehadiran',
  'jurnal-rekap': 'Rekapitulasi Jurnal',
  rekapitulasi: 'Statistik Kehadiran',
  'riwayat-admin': 'Riwayat Detail Presensi',
};

export const AppShell: React.FC<AppShellProps> = ({
  session,
  activeView,
  loadingData,
  theme,
  onToggleTheme,
  onSelectView,
  onRefresh,
  onLogout,
  onTriggerSilentVerify,
  children,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const tapTimestamps = useRef<number[]>([]);
  const isAdmin = session.role === 'admin' && Boolean(session.adminToken);

  const visibleNavItems = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  // Pintasan keyboard tersembunyi tanpa teks/petunjuk di antarmuka
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        if (!isAdmin) {
          e.preventDefault();
          onTriggerSilentVerify();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAdmin, onTriggerSilentVerify]);

  const handleEmblemTap = () => {
    if (isAdmin) return;
    const now = Date.now();
    tapTimestamps.current = tapTimestamps.current.filter((t) => now - t < 2500);
    tapTimestamps.current.push(now);
    if (tapTimestamps.current.length >= 5) {
      tapTimestamps.current = [];
      onTriggerSilentVerify();
    }
  };

  const handleNavClick = (view: ViewKey) => {
    onSelectView(view);
    setDrawerOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[var(--color-sidebar)] text-white border-r border-white/5">
      <div className="h-16 px-5 flex items-center gap-3 border-b border-white/12 shrink-0">
        <div
          onClick={handleEmblemTap}
          className="w-9 h-9 rounded-lg overflow-hidden shrink-0 select-none"
        >
          <img
            src="/icon.svg"
            alt="Masjid Al Hidayah"
            className="w-full h-full object-cover pointer-events-none"
          />
        </div>
        <span className="font-display text-[15px] font-bold text-white tracking-tight whitespace-nowrap truncate">
          Masjid Al Hidayah
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleNavClick(item.key)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold)]/50 ${
                active
                  ? 'bg-[var(--color-accent)] text-white font-semibold'
                  : 'text-[#cde2d8] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  active ? 'text-[var(--color-gold)]' : 'text-[#7ab39b]'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/12 space-y-2 shrink-0">
        {isAdmin && session.admin ? (
          <div className="px-3.5 py-2.5 rounded-lg bg-[var(--color-sidebar-soft)]">
            <p className="text-xs font-semibold text-white truncate">
              {session.admin.nama}
            </p>
            <p className="text-xs text-[var(--color-gold)]">
              {session.admin.role === 'Utama' ? 'Pengelola Utama' : 'Pengelola'}
            </p>
          </div>
        ) : session.role === 'presensi' && session.presensiToken ? (
          <div className="px-3.5 py-2.5 rounded-lg bg-[var(--color-sidebar-soft)]">
            <p className="text-xs font-semibold text-white truncate">
              {session.operatorName || 'Petugas Presensi'}
            </p>
            <p className="text-xs text-emerald-300">
              Kelola Presensi
            </p>
          </div>
        ) : null}

        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#cde2d8] hover:bg-rose-500/20 hover:text-rose-100 transition-colors duration-150 whitespace-nowrap"
        >
          <LogOut className="w-4 h-4 shrink-0 text-[#f3a6b4]" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--color-canvas)] flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:block lg:w-60 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] h-full shadow-2xl">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Tutup menu"
              className="absolute right-3 top-4 z-10 p-1.5 rounded-md text-white/75 hover:bg-white/10 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-30 h-16 bg-[var(--color-surface)] border-b border-[var(--color-line)] px-4 sm:px-8 flex items-center justify-between gap-4 pt-safe transition-colors duration-150">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[var(--color-heading)] hover:bg-[var(--color-surface-subtle)] transition-colors duration-150 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-[var(--color-heading)] truncate whitespace-nowrap">
              {VIEW_TITLES[activeView]}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Ubah ke tema terang' : 'Ubah ke tema gelap'}
              title={theme === 'dark' ? 'Tema Terang' : 'Tema Gelap'}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[var(--color-ink-secondary)] bg-[var(--color-surface-subtle)] border border-[var(--color-line)] hover:border-[var(--color-line-strong)] hover:text-[var(--color-heading)] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[var(--color-gold)]" />
                  <span className="hidden sm:inline">Terang</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[var(--color-teal)]" />
                  <span className="hidden sm:inline">Gelap</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onRefresh}
              disabled={loadingData}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[var(--color-accent-text)] bg-[var(--color-surface-subtle)] border border-[var(--color-line)] hover:border-[var(--color-line-strong)] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Muat Ulang</span>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 py-7">
          {children}
        </main>

        <footer className="no-print border-t border-[var(--color-line)] bg-[var(--color-footer)] px-4 sm:px-8 py-4 text-center text-xs font-medium text-[var(--color-ink-secondary)] pb-safe transition-colors duration-150">
          &copy; 2026 Masjid Al Hidayah
        </footer>
      </div>
    </div>
  );
};
