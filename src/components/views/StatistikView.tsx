import React, { useEffect, useRef, useState } from 'react';
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import { ClassConfig, DailySummary, JamaahItem } from '../../types';
import { ThemeMode } from '../../hooks/useTheme';
import {
  CLASS_CONFIGS,
  filterJamaahForClass,
  getOneMonthAgoJakarta,
  getTodayJakarta,
  normalizeDateStr,
} from '../../utils/format';

Chart.register(
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Legend,
  Filler,
  ChartDataLabels
);

const CHART_HEADER_THEMES = [
  { bg: 'var(--band-emerald-bg)', border: 'var(--band-emerald-border)', title: 'var(--band-emerald-title)', meta: 'var(--band-emerald-meta)' },
  { bg: 'var(--band-teal-bg)', border: 'var(--band-teal-border)', title: 'var(--band-teal-title)', meta: 'var(--band-teal-meta)' },
  { bg: 'var(--band-sky-bg)', border: 'var(--band-sky-border)', title: 'var(--band-sky-title)', meta: 'var(--band-sky-meta)' },
  { bg: 'var(--band-amber-bg)', border: 'var(--band-amber-border)', title: 'var(--band-amber-title)', meta: 'var(--band-amber-meta)' },
];

interface SingleClassChartProps {
  config: ClassConfig;
  jamaah: JamaahItem[];
  dailySummaries: DailySummary[];
  startDate: string;
  endDate: string;
  themeIndex: number;
  theme: ThemeMode;
}

const SingleClassChart: React.FC<SingleClassChartProps> = ({
  config,
  jamaah,
  dailySummaries,
  startDate,
  endDate,
  themeIndex,
  theme,
}) => {
  const headerTone = CHART_HEADER_THEMES[themeIndex % CHART_HEADER_THEMES.length];
  const isDark = theme === 'dark';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  const memberCount = filterJamaahForClass(jamaah, config.kelompok, config.kelas).length;
  const divisor = memberCount > 0 ? memberCount : 1;

  const filteredPoints = dailySummaries
    .filter((s) => {
      const matchKel = s.kelompok.toLowerCase() === config.kelompok.toLowerCase();
      const matchKls =
        config.kelompok === 'Caberawit' || config.kelompok === 'ASAD'
          ? s.kelas.toLowerCase() === config.kelas.toLowerCase()
          : true;
      if (!matchKel || !matchKls) return false;
      const d = normalizeDateStr(s.tanggal);
      if (!d) return false;
      if (startDate && d < startDate) return false;
      if (endDate && d > endDate) return false;
      return true;
    })
    .sort((a, b) => normalizeDateStr(a.tanggal).localeCompare(normalizeDateStr(b.tanggal)));

  const totalPertemuan = filteredPoints.length;
  const hadirData = filteredPoints.map((p) =>
    Number(((p.hadir / divisor) * 100).toFixed(1))
  );
  const izinData = filteredPoints.map((p) =>
    Number(((p.izin / divisor) * 100).toFixed(1))
  );
  const alfaData = filteredPoints.map((p) =>
    Number(((p.alfa / divisor) * 100).toFixed(1))
  );

  const avgHadir =
    totalPertemuan > 0
      ? (hadirData.reduce((a, b) => a + b, 0) / totalPertemuan).toFixed(1)
      : '0.0';
  const avgIzin =
    totalPertemuan > 0
      ? (izinData.reduce((a, b) => a + b, 0) / totalPertemuan).toFixed(1)
      : '0.0';
  const avgAlfa =
    totalPertemuan > 0
      ? (alfaData.reduce((a, b) => a + b, 0) / totalPertemuan).toFixed(1)
      : '0.0';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (chartRef.current) {
      chartRef.current.destroy();
      chartRef.current = null;
    }

    const labels =
      filteredPoints.length > 0
        ? filteredPoints.map((p) => {
            const parts = normalizeDateStr(p.tanggal).split('-');
            return parts.length === 3 ? `${parts[2]}/${parts[1]}` : p.tanggal;
          })
        : ['Belum Ada Data'];

    const hadirColor = isDark ? '#34d399' : '#0c6b4d';
    const izinColor = isDark ? '#fbbf24' : '#d97706';
    const alfaColor = isDark ? '#fb7185' : '#e11d48';
    const tickColor = isDark ? '#9bc0b1' : '#3d5e51';
    const gridColor = isDark ? 'rgba(132, 170, 155, 0.14)' : 'rgba(12, 107, 77, 0.08)';
    const legendColor = isDark ? '#d8ede3' : '#0d2b21';

    chartRef.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Hadir (%)',
            data: filteredPoints.length > 0 ? hadirData : [0],
            borderColor: hadirColor,
            backgroundColor: isDark ? 'rgba(52, 211, 153, 0.14)' : 'rgba(12, 107, 77, 0.12)',
            borderWidth: 2.25,
            pointBackgroundColor: hadirColor,
            pointRadius: 3.5,
            tension: 0.25,
            fill: true,
          },
          {
            label: 'Izin (%)',
            data: filteredPoints.length > 0 ? izinData : [0],
            borderColor: izinColor,
            backgroundColor: isDark ? 'rgba(251, 191, 36, 0.10)' : 'rgba(217, 119, 6, 0.08)',
            borderWidth: 2,
            pointBackgroundColor: izinColor,
            pointRadius: 3.5,
            tension: 0.25,
            fill: true,
          },
          {
            label: 'Alfa (%)',
            data: filteredPoints.length > 0 ? alfaData : [0],
            borderColor: alfaColor,
            backgroundColor: isDark ? 'rgba(251, 113, 133, 0.10)' : 'rgba(225, 29, 72, 0.08)',
            borderWidth: 2,
            pointBackgroundColor: alfaColor,
            pointRadius: 3.5,
            tension: 0.25,
            fill: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: {
          padding: { top: 20, right: 12, bottom: 4, left: 4 },
        },
        plugins: {
          legend: {
            position: 'top',
            labels: {
              color: legendColor,
              boxWidth: 10,
              boxHeight: 10,
              padding: 14,
              font: { family: 'DM Sans, system-ui, sans-serif', size: 11, weight: 'bold' },
            },
          },
          tooltip: {
            callbacks: {
              label: (context) => `${context.dataset.label}: ${context.raw}%`,
            },
          },
          datalabels: {
            anchor: (context) => {
              const v = Number(context.dataset.data[context.dataIndex] ?? 0);
              return v >= 100 ? 'center' : 'end';
            },
            align: (context) => {
              const v = Number(context.dataset.data[context.dataIndex] ?? 0);
              return v >= 100 ? 'bottom' : 'top';
            },
            offset: 4,
            formatter: (val) => (Number(val) > 0 ? `${val}%` : ''),
            font: { size: 10, weight: 'bold' },
            color: (context) => String(context.dataset.borderColor || legendColor),
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            suggestedMax: 100,
            max: 100,
            grid: { color: gridColor },
            ticks: {
              color: tickColor,
              stepSize: 20,
              callback: (val) => (Number(val) <= 100 ? `${val}%` : ''),
              font: { size: 10 },
            },
          },
          x: {
            grid: { color: gridColor },
            ticks: { color: tickColor, font: { size: 10 } },
          },
        },
      },
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [filteredPoints.length, startDate, endDate, divisor, config.kelompok, config.kelas, hadirData.join(','), izinData.join(','), alfaData.join(','), isDark]);

  const periodeText =
    startDate && endDate ? `${startDate} s/d ${endDate}` : 'Seluruh riwayat';

  return (
    <section className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xl overflow-hidden">
      <div
        className="px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-2"
        style={{ backgroundColor: headerTone.bg, borderBottomColor: headerTone.border }}
      >
        <h3 className="text-sm font-bold" style={{ color: headerTone.title }}>
          {config.title}
        </h3>
        <span
          className="text-xs font-semibold font-mono tabular-nums"
          style={{ color: headerTone.meta }}
        >
          {periodeText} &middot; {memberCount} jamaah
        </span>
      </div>

      <div className="p-5 space-y-3">
        {totalPertemuan > 0 ? (
          <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
            <span className="text-[var(--color-ink-muted)] font-sans">
              Rata-rata ({totalPertemuan} pertemuan):
            </span>
            <span className="font-bold text-emerald-700 dark:text-emerald-300">Hadir {avgHadir}%</span>
            <span className="font-bold text-amber-600 dark:text-amber-300">Izin {avgIzin}%</span>
            <span className="font-bold text-rose-600 dark:text-rose-300">Alfa {avgAlfa}%</span>
          </div>
        ) : (
          <p className="text-xs text-[var(--color-ink-muted)]">
            Belum ada data presensi pada rentang waktu ini.
          </p>
        )}

        <div className="relative h-64 sm:h-72 w-full">
          <canvas ref={canvasRef} />
        </div>
      </div>
    </section>
  );
};

interface StatistikViewProps {
  jamaah: JamaahItem[];
  dailySummaries: DailySummary[];
  isAdmin: boolean;
  theme: ThemeMode;
}

export const StatistikView: React.FC<StatistikViewProps> = ({
  jamaah,
  dailySummaries,
  isAdmin,
  theme,
}) => {
  const [startDate, setStartDate] = useState(() => (isAdmin ? getOneMonthAgoJakarta() : ''));
  const [endDate, setEndDate] = useState(() => (isAdmin ? getTodayJakarta() : ''));

  const effectiveStart = isAdmin ? startDate : '';
  const effectiveEnd = isAdmin ? endDate : '';

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[var(--color-line)]">
        <div>
          <h2 className="text-xl font-bold text-[var(--color-heading)] tracking-tight">
            Statistik Kehadiran
          </h2>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Persentase kehadiran harian per kelompok dan kelas usia.
          </p>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-end gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-[var(--color-heading)] mb-1">
                Tanggal Mulai
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-9 px-2.5 text-xs font-mono border border-[var(--color-line-strong)] rounded-lg bg-[var(--color-surface-muted)] text-[var(--color-ink)] focus-visible:outline-none focus-visible:bg-[var(--color-surface)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]/25 focus-visible:border-[var(--color-accent)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--color-heading)] mb-1">
                Tanggal Akhir
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-9 px-2.5 text-xs font-mono border border-[var(--color-line-strong)] rounded-lg bg-[var(--color-surface-muted)] text-[var(--color-ink)] focus-visible:outline-none focus-visible:bg-[var(--color-surface)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]/25 focus-visible:border-[var(--color-accent)]"
              />
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5">
        {CLASS_CONFIGS.map((cfg, idx) => (
          <SingleClassChart
            key={`${cfg.kelompok}-${cfg.kelas}`}
            config={cfg}
            jamaah={jamaah}
            dailySummaries={dailySummaries}
            startDate={effectiveStart}
            endDate={effectiveEnd}
            themeIndex={idx}
            theme={theme}
          />
        ))}
      </div>
    </div>
  );
};
