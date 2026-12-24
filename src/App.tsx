import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AuthSession,
  OperationalData,
  PresensiRecord,
  ViewKey,
} from './types';
import { callGasApi } from './services/api';
import { useTheme } from './hooks/useTheme';
import { PinGate } from './components/PinGate';
import { AppShell } from './components/AppShell';
import { ConfirmModal, ToastBanner, ToastState } from './components/UiPrimitives';
import { BerandaView } from './components/views/BerandaView';
import { PengurusView } from './components/views/PengurusView';
import { InventarisView } from './components/views/InventarisView';
import { JamaahView } from './components/views/JamaahView';
import { PresensiView } from './components/views/PresensiView';
import { MonitoringView } from './components/views/MonitoringView';
import { JurnalRekapView } from './components/views/JurnalRekapView';
import { StatistikView } from './components/views/StatistikView';
import { AdminHistoryView } from './components/views/AdminHistoryView';
import {
  FormModal,
  FormModalMode,
  SilentVerifyModal,
} from './components/modals/FormModal';

const EMPTY_DATA: OperationalData = {
  pengurus: [],
  inventaris: [],
  jamaah: [],
  kegiatan: [],
  dailySummaries: [],
  monitoringSummaries: [],
  attendanceKeys: [],
};

export default function App() {
  const { theme, toggleTheme } = useTheme();
  // Token sesi disimpan hanya di memori React (bukan localStorage/PIN asli)
  const [session, setSession] = useState<AuthSession | null>(null);
  const [activeView, setActiveView] = useState<ViewKey>('beranda');
  const [data, setData] = useState<OperationalData>(EMPTY_DATA);
  const [presensiDetail, setPresensiDetail] = useState<PresensiRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [busyMutation, setBusyMutation] = useState(false);

  const [formMode, setFormMode] = useState<FormModalMode>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    sheet: string;
    id: string;
    label: string;
  } | null>(null);

  const [silentOpen, setSilentOpen] = useState(false);
  const [silentBusy, setSilentBusy] = useState(false);
  const [silentError, setSilentError] = useState<string | null>(null);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (message: string, type: ToastState['type'] = 'info') => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({ id: Date.now(), message, type });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 4200);
    },
    []
  );

  // ACCESS_REQUIRED: hapus seluruh token & state data, kembali ke layar PIN
  const handleAccessRequired = useCallback(() => {
    setSession(null);
    setData(EMPTY_DATA);
    setPresensiDetail([]);
    setFormMode(null);
    setConfirmDelete(null);
    setSilentOpen(false);
    setActiveView('beranda');
    showToast('Sesi berakhir. Silakan masukkan PIN kembali.', 'info');
  }, [showToast]);

  // UNAUTHORIZED: turunkan hak akses secara aman sesuai token tersisa
  const handleUnauthorized = useCallback(() => {
    setSession((prev) => {
      if (!prev) return null;
      if (prev.role === 'admin' && prev.presensiToken) {
        return { ...prev, role: 'presensi', adminToken: null, admin: null };
      }
      return {
        ...prev,
        role: 'access',
        presensiToken: null,
        adminToken: null,
        admin: null,
        operatorName: null,
      };
    });
    setPresensiDetail([]);
    setFormMode(null);
    setConfirmDelete(null);
    setActiveView((prev) => (prev === 'riwayat-admin' ? 'beranda' : prev));
    showToast('Sesi lanjutan berakhir. Hak akses disesuaikan kembali.', 'info');
  }, [showToast]);

  const fetchAllData = useCallback(
    async (activeSession: AuthSession) => {
      setLoadingData(true);
      const res = await callGasApi(
        { action: 'get_all_data' },
        {
          accessToken: activeSession.accessToken,
          presensiToken: activeSession.presensiToken,
          adminToken: activeSession.adminToken,
          onAccessRequired: handleAccessRequired,
          onUnauthorized: handleUnauthorized,
        }
      );

      if (res.success) {
        setData({
          pengurus: Array.isArray(res.pengurus) ? res.pengurus : [],
          inventaris: Array.isArray(res.inventaris) ? res.inventaris : [],
          jamaah: Array.isArray(res.jamaah) ? res.jamaah : [],
          kegiatan: Array.isArray(res.kegiatan) ? res.kegiatan : [],
          dailySummaries: Array.isArray(res.dailySummaries) ? res.dailySummaries : [],
          monitoringSummaries: Array.isArray(res.monitoringSummaries)
            ? res.monitoringSummaries
            : [],
          attendanceKeys: Array.isArray(res.attendanceKeys) ? res.attendanceKeys : [],
        });

        // Ambil riwayat detail & daftar admin hanya jika server mengonfirmasi sesi admin valid
        if (activeSession.role === 'admin' && activeSession.adminToken) {
          const adminRes = await callGasApi(
            { action: 'get_riwayat_admin' },
            {
              accessToken: activeSession.accessToken,
              presensiToken: activeSession.presensiToken,
              adminToken: activeSession.adminToken,
              onAccessRequired: handleAccessRequired,
              onUnauthorized: handleUnauthorized,
            }
          );
          if (adminRes.success) {
            setPresensiDetail(Array.isArray(adminRes.presensi) ? adminRes.presensi : []);
          }
        } else {
          setPresensiDetail([]);
        }
      } else if (res.code !== 'ACCESS_REQUIRED') {
        showToast(res.message || 'Gagal memuat data dari Google Sheets.', 'error');
      }
      setLoadingData(false);
    },
    [handleAccessRequired, handleUnauthorized, showToast]
  );

  useEffect(() => {
    if (session) {
      void fetchAllData(session);
    }
  }, [session?.accessToken, session?.presensiToken, session?.adminToken]);

  const handleVerified = (nextSession: AuthSession) => {
    setSession(nextSession);
    setActiveView('beranda');
    showToast(
      nextSession.role === 'admin' && nextSession.admin
        ? `Selamat datang, ${nextSession.admin.nama}.`
        : nextSession.role === 'presensi'
          ? `Selamat datang, ${nextSession.operatorName || 'Petugas Presensi'}.`
          : 'Verifikasi berhasil.',
      'success'
    );
  };

  const handleLogout = async () => {
    if (session) {
      await callGasApi({
        action: 'logout_access',
        accessToken: session.accessToken,
        presensiToken: session.presensiToken,
        adminToken: session.adminToken,
      });
    }
    setSession(null);
    setData(EMPTY_DATA);
    setPresensiDetail([]);
    setFormMode(null);
    setConfirmDelete(null);
    setSilentOpen(false);
    setActiveView('beranda');
  };

  const handleSilentVerify = async (pin: string) => {
    if (!session) return;
    setSilentBusy(true);
    setSilentError(null);
    let res = await callGasApi(
      { action: 'verify_role', pin },
      {
        accessToken: session.accessToken,
        onAccessRequired: handleAccessRequired,
      }
    );
    // Kompatibilitas mundur jika deployment Apps Script belum diperbarui ke verify_role
    if (res.code === 'UNKNOWN_ACTION') {
      res = await callGasApi(
        { action: 'verify_admin', pin },
        {
          accessToken: session.accessToken,
          onAccessRequired: handleAccessRequired,
        }
      );
    }
    setSilentBusy(false);

    if (res.success && res.role === 'admin' && res.adminToken && res.admin) {
      setSilentOpen(false);
      setSilentError(null);
      setSession({
        ...session,
        role: 'admin',
        presensiToken: res.presensiToken || session.presensiToken,
        adminToken: res.adminToken,
        admin: res.admin,
        operatorName: res.admin.nama,
      });
      showToast(`Selamat datang, ${res.admin.nama}.`, 'success');
    } else if (res.success && res.role === 'presensi' && res.presensiToken) {
      setSilentOpen(false);
      setSilentError(null);
      const nextOperator = res.operator?.nama || 'Petugas Presensi';
      setSession({
        ...session,
        role: 'presensi',
        presensiToken: res.presensiToken,
        adminToken: null,
        admin: null,
        operatorName: nextOperator,
      });
      showToast(`Akses presensi aktif untuk ${nextOperator}.`, 'success');
    } else {
      setSilentError(res.message || 'Verifikasi tidak berhasil.');
    }
  };

  const handleFormAction = async (
    action: string,
    payload: Record<string, unknown>
  ): Promise<boolean> => {
    if (!session || session.role !== 'admin' || !session.adminToken) return false;
    setBusyMutation(true);
    const res = await callGasApi(
      { action, ...payload },
      {
        accessToken: session.accessToken,
        presensiToken: session.presensiToken,
        adminToken: session.adminToken,
        onAccessRequired: handleAccessRequired,
        onUnauthorized: handleUnauthorized,
      }
    );
    setBusyMutation(false);

    if (res.success) {
      showToast(res.message || 'Data berhasil disimpan.', 'success');
      await fetchAllData(session);
      return true;
    }
    showToast(res.message || 'Gagal menyimpan data.', 'error');
    return false;
  };

  const handleLoadPresensiKelas = useCallback(
    async (
      kelompok: string,
      kelas: string,
      tanggal: string
    ): Promise<PresensiRecord[]> => {
      if (!session || (!session.presensiToken && !session.adminToken)) return [];
      const res = await callGasApi(
        { action: 'get_presensi_kelas', kelompok, kelas, tanggal },
        {
          accessToken: session.accessToken,
          presensiToken: session.presensiToken,
          adminToken: session.adminToken,
          onAccessRequired: handleAccessRequired,
          onUnauthorized: handleUnauthorized,
        }
      );
      if (res.success && Array.isArray(res.presensi)) {
        return res.presensi;
      }
      return [];
    },
    [session, handleAccessRequired, handleUnauthorized]
  );

  const handleSavePresensiBatch = async (
    records: Array<Record<string, unknown>>
  ): Promise<boolean> => {
    if (!session) return false;
    const allowed =
      (session.role === 'admin' && Boolean(session.adminToken)) ||
      (session.role === 'presensi' && Boolean(session.presensiToken));
    if (!allowed) return false;

    setBusyMutation(true);
    const res = await callGasApi(
      { action: 'save_presensi_batch', records },
      {
        accessToken: session.accessToken,
        presensiToken: session.presensiToken,
        adminToken: session.adminToken,
        onAccessRequired: handleAccessRequired,
        onUnauthorized: handleUnauthorized,
      }
    );
    setBusyMutation(false);

    if (res.success) {
      showToast(res.message || 'Presensi dan jurnal berhasil disimpan.', 'success');
      await fetchAllData(session);
      return true;
    }
    showToast(res.message || 'Gagal menyimpan presensi.', 'error');
    return false;
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete || !session || !session.adminToken) return;
    const ok = await handleFormAction(`delete_${confirmDelete.sheet.toLowerCase()}`, {
      id: confirmDelete.id,
    });
    if (ok) setConfirmDelete(null);
  };

  if (!session) {
    return (
      <>
        <PinGate
          onVerified={handleVerified}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  const isAdmin = session.role === 'admin' && Boolean(session.adminToken);
  const canManagePresensi =
    isAdmin || (session.role === 'presensi' && Boolean(session.presensiToken));

  return (
    <>
      <AppShell
        session={session}
        activeView={activeView}
        loadingData={loadingData}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSelectView={setActiveView}
        onRefresh={() => void fetchAllData(session)}
        onLogout={() => void handleLogout()}
        onTriggerSilentVerify={() => {
          setSilentError(null);
          setSilentOpen(true);
        }}
      >
        {loadingData && data.jamaah.length === 0 && data.kegiatan.length === 0 ? (
          <div className="space-y-6">
            <div className="rounded-xl bg-[var(--color-accent)] p-6 sm:p-7 flex flex-col gap-2">
              <div className="h-6 w-60 bg-white/25 rounded-md animate-pulse" />
              <div className="h-4 w-72 max-w-full bg-white/20 rounded-md animate-pulse" />
              <p className="mt-1 text-xs font-medium text-[var(--color-gold)]">
                Memuat data Masjid Al Hidayah...
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                'var(--band-emerald-bg)',
                'var(--band-teal-bg)',
                'var(--band-amber-bg)',
              ].map((bandColor, idx) => (
                <div
                  key={idx}
                  className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xl overflow-hidden"
                >
                  <div
                    className="h-10 px-5 flex items-center"
                    style={{ backgroundColor: bandColor }}
                  >
                    <div className="h-3 w-28 bg-current/15 rounded animate-pulse" />
                  </div>
                  <div className="p-5 space-y-3">
                    <div className="h-4 w-3/4 bg-[var(--color-surface-subtle)] rounded animate-pulse" />
                    <div className="h-3 w-1/2 bg-[var(--color-surface-subtle)] rounded animate-pulse" />
                    <div className="h-3 w-full bg-[var(--color-surface-muted)] rounded animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            {activeView === 'beranda' && (
              <BerandaView
                kegiatan={data.kegiatan}
                isAdmin={isAdmin}
                onAdd={() => setFormMode({ type: 'Kegiatan' })}
                onDelete={(id) =>
                  setConfirmDelete({
                    sheet: 'Kegiatan',
                    id,
                    label: 'agenda kegiatan ini',
                  })
                }
              />
            )}

            {activeView === 'pengurus' && (
              <PengurusView
                pengurus={data.pengurus}
                isAdmin={isAdmin}
                onAdd={() => setFormMode({ type: 'Pengurus' })}
                onDelete={(id) =>
                  setConfirmDelete({
                    sheet: 'Pengurus',
                    id,
                    label: 'data pengurus ini',
                  })
                }
              />
            )}

            {activeView === 'inventaris' && (
              <InventarisView
                inventaris={data.inventaris}
                isAdmin={isAdmin}
                onAdd={() => setFormMode({ type: 'Inventaris' })}
                onDelete={(id) =>
                  setConfirmDelete({
                    sheet: 'Inventaris',
                    id,
                    label: 'data inventaris ini',
                  })
                }
              />
            )}

            {activeView === 'jamaah' && (
              <JamaahView
                jamaah={data.jamaah}
                isAdmin={isAdmin}
                onAdd={() => setFormMode({ type: 'Jamaah', item: null })}
                onEdit={(item) => setFormMode({ type: 'Jamaah', item })}
                onDelete={(id) =>
                  setConfirmDelete({
                    sheet: 'Jamaah',
                    id,
                    label: 'data jamaah ini',
                  })
                }
              />
            )}

            {activeView === 'kelompok' && (
              <PresensiView
                jamaah={data.jamaah}
                dailySummaries={data.dailySummaries}
                presensiDetail={isAdmin ? presensiDetail : []}
                isAdmin={isAdmin}
                canManagePresensi={canManagePresensi}
                saving={busyMutation}
                onSaveBatch={handleSavePresensiBatch}
                onLoadPresensiKelas={handleLoadPresensiKelas}
              />
            )}

            {activeView === 'monitoring' && (
              <MonitoringView
                jamaah={data.jamaah}
                monitoringSummaries={data.monitoringSummaries}
                dailySummaries={data.dailySummaries}
                presensiDetail={isAdmin ? presensiDetail : []}
                isAdmin={isAdmin}
              />
            )}

            {activeView === 'jurnal-rekap' && (
              <JurnalRekapView
                dailySummaries={data.dailySummaries}
                presensiDetail={isAdmin ? presensiDetail : []}
                isAdmin={isAdmin}
              />
            )}

            {activeView === 'rekapitulasi' && (
              <StatistikView
                jamaah={data.jamaah}
                dailySummaries={data.dailySummaries}
                isAdmin={isAdmin}
                theme={theme}
              />
            )}

            {activeView === 'riwayat-admin' && isAdmin && (
              <AdminHistoryView presensiDetail={presensiDetail} />
            )}
          </>
        )}
      </AppShell>

      <FormModal
        mode={formMode}
        busy={busyMutation}
        onClose={() => setFormMode(null)}
        onSubmit={handleFormAction}
      />

      <ConfirmModal
        open={!!confirmDelete}
        title="Konfirmasi Hapus"
        message={
          confirmDelete
            ? `Apakah Anda yakin ingin menghapus ${confirmDelete.label}? Tindakan ini tidak dapat dibatalkan.`
            : ''
        }
        busy={busyMutation}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setConfirmDelete(null)}
      />

      <SilentVerifyModal
        open={silentOpen}
        busy={silentBusy}
        error={silentError}
        onClose={() => setSilentOpen(false)}
        onVerify={handleSilentVerify}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
