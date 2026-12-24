import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, ArrowRight, Loader2, ShieldAlert, Sun, Moon } from 'lucide-react';
import { callGasApi } from '../services/api';
import { AuthSession } from '../types';
import { ThemeMode } from '../hooks/useTheme';

interface PinGateProps {
  onVerified: (session: AuthSession) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const PinGate: React.FC<PinGateProps> = ({
  onVerified,
  theme,
  onToggleTheme,
}) => {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isConfigIssue, setIsConfigIssue] = useState(false);
  const [remainingAttempts, setRemainingAttempts] = useState<number | null>(null);
  const [lockSeconds, setLockSeconds] = useState(0);

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setLockSeconds((prev) => {
        if (prev <= 1) {
          setErrorMessage(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockSeconds]);

  const formatCountdown = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || lockSeconds > 0) return;

    const cleanPin = pin.trim();
    if (!cleanPin) {
      setErrorMessage('Masukkan PIN terlebih dahulu.');
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    setIsConfigIssue(false);

    const res = await callGasApi({
      action: 'verify_entry',
      pin: cleanPin,
    });

    setLoading(false);

    if (res.success && res.accessToken) {
      setPin('');
      setRemainingAttempts(null);
      setLockSeconds(0);
      const isAdminRole = res.role === 'admin' && Boolean(res.adminToken);
      const isPresensiRole = !isAdminRole && res.role === 'presensi' && Boolean(res.presensiToken);
      onVerified({
        role: isAdminRole ? 'admin' : isPresensiRole ? 'presensi' : 'access',
        accessToken: res.accessToken,
        presensiToken:
          (isAdminRole || isPresensiRole) && res.presensiToken
            ? res.presensiToken
            : null,
        adminToken: isAdminRole && res.adminToken ? res.adminToken : null,
        admin: isAdminRole && res.admin ? res.admin : null,
        operatorName: isPresensiRole
          ? res.operator?.nama || 'Petugas Presensi'
          : isAdminRole && res.admin
            ? res.admin.nama
            : null,
      });
      return;
    }

    setPin('');
    if (res.code === 'GAS_NOT_CONFIGURED' || res.code === 'NOT_CONFIGURED') {
      setIsConfigIssue(true);
    }
    if (typeof res.remainingAttempts === 'number') {
      setRemainingAttempts(res.remainingAttempts);
    }
    if (typeof res.retryAfterSeconds === 'number' && res.retryAfterSeconds > 0) {
      setLockSeconds(res.retryAfterSeconds);
    }
    setErrorMessage(res.message || 'Verifikasi tidak berhasil. Silakan coba kembali.');
  };

  const isLocked = lockSeconds > 0;

  return (
    <div className="min-h-screen entry-grid flex flex-col justify-between p-5 sm:p-8">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Aktifkan tema terang' : 'Aktifkan tema gelap'}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#e7f4ee] bg-white/10 hover:bg-white/18 border border-white/15 rounded-lg transition-colors duration-150"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-[var(--color-gold)]" />
              <span>Terang</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-[var(--color-gold)]" />
              <span>Gelap</span>
            </>
          )}
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center py-6">
        <div className="w-full max-w-sm bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xl overflow-hidden shadow-2xl shadow-black/35">
          <div className="h-1.5 bg-[var(--color-gold)]" aria-hidden="true" />
          <div className="p-8">
            <div className="flex flex-col items-center text-center mb-7">
              <img
                src="/icon.svg"
                alt="Masjid Al Hidayah"
                className="w-14 h-14 rounded-xl mb-4"
              />
              <h1 className="text-xl font-bold tracking-tight text-[var(--color-heading)]">
                Masjid Al Hidayah
              </h1>
              <p className="mt-1.5 text-sm text-[var(--color-ink-muted)] leading-relaxed">
                Masukkan PIN untuk membuka data dan presensi.
              </p>
            </div>

          <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
            <div>
              <label
                htmlFor="entry-pin-input"
                className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5"
              >
                PIN Akses
              </label>
              <div className="relative">
                <input
                  id="entry-pin-input"
                  name="pin"
                  type={showPin ? 'text' : 'password'}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  disabled={loading || isLocked}
                  autoFocus
                  autoComplete="new-password"
                  placeholder="Masukkan PIN"
                  className="w-full h-11 rounded-lg border border-[var(--color-line-strong)] bg-[var(--color-surface-muted)] pl-3.5 pr-11 text-sm font-mono tracking-wider text-[var(--color-ink)] placeholder:font-sans placeholder:tracking-normal placeholder:text-[var(--color-ink-muted)]/70 focus-visible:outline-none focus-visible:bg-[var(--color-surface)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]/25 focus-visible:border-[var(--color-accent)] disabled:bg-[var(--color-surface-subtle)] disabled:text-[var(--color-ink-muted)] transition-colors duration-150"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((v) => !v)}
                  disabled={loading || isLocked}
                  aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-md text-[var(--color-accent-text)] hover:bg-[var(--color-surface-subtle)] transition-colors duration-150 disabled:opacity-40"
                >
                  {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className={`rounded-xl border px-4 py-3 text-sm leading-relaxed flex items-start gap-2.5 ${
                  isConfigIssue
                    ? 'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/50 dark:border-amber-700/60 dark:text-amber-200'
                    : 'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/50 dark:border-rose-700/60 dark:text-rose-200'
                }`}
              >
                <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
                <div className="space-y-1">
                  <p>{errorMessage}</p>
                  {isLocked && (
                    <p className="text-xs font-mono tabular-nums opacity-85">
                      Coba lagi dalam {formatCountdown(lockSeconds)}
                    </p>
                  )}
                  {!isLocked && remainingAttempts !== null && remainingAttempts > 0 && (
                    <p className="text-xs opacity-80">
                      Sisa percobaan sebelum jeda sementara:{' '}
                      <span className="font-mono tabular-nums font-semibold">
                        {remainingAttempts}
                      </span>
                    </p>
                  )}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || isLocked || !pin.trim()}
              className="w-full h-11 rounded-lg bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-gold)] focus-visible:ring-offset-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memverifikasi...</span>
                </>
              ) : isLocked ? (
                <span className="font-mono tabular-nums">
                  Terkunci ({formatCountdown(lockSeconds)})
                </span>
              ) : (
                <>
                  <span>Masuk</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
          </div>
        </div>
      </div>

      <footer className="text-center text-xs text-[#f2c14e]/80 pt-6">
        &copy; 2026 Masjid Al Hidayah
      </footer>
    </div>
  );
};
