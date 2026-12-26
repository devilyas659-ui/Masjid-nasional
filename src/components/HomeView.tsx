import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BellRing,
  Calendar,
  ChevronDown,
  ChevronUp,
  Headphones,
  Play,
  Radio,
  Volume2,
  Wallet,
} from 'lucide-react';
import { HERO_IMAGE } from '../lib/defaultData';
import { PWAInstallButton } from './PWAInstallButton';
import {
  calculateSurabayaPrayerTimes,
  formatIndonesianDate,
  formatRupiah,
  formatShortHijriDate,
  getSurabayaNow,
} from '../lib/prayerTimes';
import type {
  ActiveTab,
  Announcement,
  JumatSchedule,
  KajianStream,
  MasjidSettings,
  PrayerTimeEntry,
} from '../types/mosque';

interface HomeViewProps {
  settings: MasjidSettings;
  prayerTimes: PrayerTimeEntry[];
  nextPrayer: PrayerTimeEntry;
  countdownText: string;
  currentTimeWib: string;
  currentDateWib: string;
  adzanAutoEnabled: boolean;
  onToggleAdzanAuto: () => void;
  onTestAdzanSound: () => void;
  pushPermission: NotificationPermission | 'unsupported';
  onRequestPushPermission: () => void;
  announcements: Announcement[];
  featuredJumat: JumatSchedule | undefined;
  liveKajian: KajianStream | undefined;
  balanceSummary: { balance: number; income: number; expense: number };
  onSelectTab: (tab: ActiveTab) => void;
  onOpenNotifications: () => void;
  unreadAnnouncementsCount: number;
  onNotify?: (msg: string) => void;
}

const CATEGORY_LABELS: Record<Announcement['category'], string> = {
  penting: 'Penting',
  jumat: 'Khusus Jumat',
  kajian: 'Kajian Live',
  infaq: 'Laporan Infaq',
  umum: 'Pengumuman',
};

export function HomeView({
  settings,
  prayerTimes,
  nextPrayer,
  countdownText,
  currentTimeWib,
  currentDateWib,
  adzanAutoEnabled,
  onToggleAdzanAuto,
  onTestAdzanSound,
  pushPermission,
  onRequestPushPermission,
  announcements,
  featuredJumat,
  liveKajian,
  balanceSummary,
  onSelectTab,
  onOpenNotifications,
  unreadAnnouncementsCount,
  onNotify,
}: HomeViewProps) {
  const [showWeekly, setShowWeekly] = useState(false);

  const hijriDate = useMemo(() => formatShortHijriDate(new Date()), []);

  const weeklySchedule = useMemo(() => {
    const now = getSurabayaNow();
    const offsets = {
      offsetSubuh: settings.offsetSubuh,
      offsetDzuhur: settings.offsetDzuhur,
      offsetAshar: settings.offsetAshar,
      offsetMaghrib: settings.offsetMaghrib,
      offsetIsya: settings.offsetIsya,
    };
    const rows = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(Date.UTC(now.year, now.month - 1, now.day + i));
      const y = d.getUTCFullYear();
      const m = d.getUTCMonth() + 1;
      const day = d.getUTCDate();
      const times = calculateSurabayaPrayerTimes(y, m, day, offsets);
      const iso = `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const label = new Intl.DateTimeFormat('id-ID', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        timeZone: 'UTC',
      }).format(d);
      rows.push({
        iso,
        label,
        isFriday: d.getUTCDay() === 5,
        times,
      });
    }
    return rows;
  }, [settings]);

  return (
    <div className="space-y-12 pb-16">
      {/* Institutional Hero Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left: Calm Editorial Headline & Countdown Anchor */}
          <div className="lg:col-span-5 flex flex-col justify-between bg-white border border-[#E5E2D9] rounded-xl p-6 sm:p-8">
            <div>
              <p className="text-xs font-medium text-[#5C625C] tracking-wide mb-3">
                {settings.district}, {settings.city} · {hijriDate || 'WIB'}
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.6rem] font-semibold leading-[1.15] text-[#181A18] tracking-tight text-balance">
                {settings.name}
              </h1>
              <p className="mt-4 text-sm sm:text-[15px] text-[#5C625C] leading-relaxed">
                {settings.welcomeNote ||
                  'Jadwal sholat akurat Kota Surabaya, informasi khusus Jumat, kajian streaming HD, dan laporan infaq transparan untuk jamaah.'}
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-[#E5E2D9]">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-[#5C625C] mb-1">Waktu Sholat Berikutnya</p>
                  <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#145338]">
                    {nextPrayer.label}{' '}
                    <span className="font-mono text-xl sm:text-2xl font-medium text-[#181A18] tabular-nums">
                      {nextPrayer.time}
                    </span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-[#5C625C] mb-1">Menuju Adzan</p>
                  <p className="font-mono text-xl sm:text-2xl font-semibold text-[#145338] tabular-nums">
                    -{countdownText}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectTab('jumat')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#145338] rounded-lg hover:bg-[#0F402B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Jadwal Jumat</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectTab('kajian')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#181A18] bg-[#F8F7F3] border border-[#E5E2D9] rounded-lg hover:bg-[#EFECE4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Radio className="w-4 h-4 text-[#145338]" />
                  <span>{liveKajian?.isLive ? 'Tonton Live HD' : 'Kajian HD'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right: Architectural Photography with Measured Scrim */}
          <div className="lg:col-span-7 relative min-h-[280px] lg:min-h-[420px] rounded-xl overflow-hidden border border-[#E5E2D9] bg-[#E8E4DA]">
            <img
              src={HERO_IMAGE}
              alt="Arsitektur Masjid Digital Kota Surabaya saat fajar"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 text-white">
              <div>
                <p className="text-xs text-white/80 mb-1">{currentDateWib}</p>
                <p className="font-mono text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums">
                  {currentTimeWib}{' '}
                  <span className="text-sm font-sans font-normal text-white/85">WIB</span>
                </p>
              </div>
              <p className="text-xs sm:text-sm text-white/90 max-w-xs sm:text-right leading-relaxed">
                {settings.address}, {settings.district}
              </p>
            </div>
          </div>
        </div>

        {/* Operational Utility Ribbon */}
        <div className="mt-6 bg-white border border-[#E5E2D9] rounded-xl px-5 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 sm:gap-5 text-sm">
            <button
              type="button"
              onClick={onToggleAdzanAuto}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                adzanAutoEnabled
                  ? 'bg-[#145338]/10 text-[#145338] border-[#145338]/25'
                  : 'bg-[#F8F7F3] text-[#5C625C] border-[#E5E2D9] hover:text-[#181A18]'
              }`}
            >
              <Volume2 className="w-4 h-4" />
              <span>Pengingat Adzan: {adzanAutoEnabled ? 'Aktif' : 'Nonaktif'}</span>
            </button>
            <button
              type="button"
              onClick={onTestAdzanSound}
              className="text-xs sm:text-sm font-medium text-[#145338] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Uji Suara Adzan
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {pushPermission === 'granted' ? (
              <span className="text-xs sm:text-sm text-[#145338] font-medium">
                Notifikasi Push Aktif
              </span>
            ) : pushPermission === 'unsupported' ? (
              <span className="text-xs text-[#5C625C]">
                Notifikasi browser tidak didukung di perangkat ini
              </span>
            ) : (
              <button
                type="button"
                onClick={onRequestPushPermission}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#181A18] bg-[#F8F7F3] border border-[#E5E2D9] rounded-lg hover:bg-[#EFECE4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Bell className="w-4 h-4 text-[#145338]" />
                <span>Aktifkan Notifikasi Push</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenNotifications}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#145338] bg-[#145338]/10 rounded-lg hover:bg-[#145338]/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BellRing className="w-4 h-4" />
              <span>
                Pengumuman{unreadAnnouncementsCount > 0 ? ` (${unreadAnnouncementsCount})` : ''}
              </span>
            </button>

            <PWAInstallButton variant="subtle" onCopied={onNotify} />
          </div>
        </div>
      </section>

      {/* Daily Prayer Times Surabaya (Separated from Jumat Special View) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#181A18]">
              Jadwal Sholat Harian Kota Surabaya
            </h2>
            <p className="mt-1 text-sm text-[#5C625C]">
              Perhitungan standar Kemenag RI (7.2575° S, 112.7521° E · WIB · ihtiyat 2 menit)
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowWeekly((v) => !v)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#145338] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Calendar className="w-4 h-4" />
            <span>{showWeekly ? 'Sembunyikan Jadwal 7 Hari' : 'Lihat Jadwal 7 Hari'}</span>
            {showWeekly ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {prayerTimes.map((item) => {
            const isNext = item.key === nextPrayer.key;
            return (
              <div
                key={item.key}
                className={`rounded-xl p-4 border transition-colors ${
                  isNext
                    ? 'bg-[#145338] text-white border-[#145338]'
                    : 'bg-white text-[#181A18] border-[#E5E2D9]'
                }`}
              >
                <p
                  className={`text-xs font-medium ${
                    isNext ? 'text-white/80' : 'text-[#5C625C]'
                  }`}
                >
                  {item.label}
                </p>
                <p
                  className={`font-mono text-2xl font-semibold mt-1 tabular-nums ${
                    isNext ? 'text-white' : 'text-[#181A18]'
                  }`}
                >
                  {item.time}
                </p>
                <p
                  className={`text-xs mt-1 ${
                    isNext ? 'text-white/75' : 'text-[#8C6A3E]'
                  }`}
                >
                  {isNext ? 'Berikutnya' : item.arabicLabel}
                </p>
              </div>
            );
          })}
        </div>

        {showWeekly && (
          <div className="mt-6 bg-white border border-[#E5E2D9] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F8F7F3] border-b border-[#E5E2D9] text-left text-xs font-medium text-[#5C625C]">
                  <tr>
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-3 text-right">Imsak</th>
                    <th className="py-3 px-3 text-right">Subuh</th>
                    <th className="py-3 px-3 text-right">Dzuhur</th>
                    <th className="py-3 px-3 text-right">Ashar</th>
                    <th className="py-3 px-3 text-right">Maghrib</th>
                    <th className="py-3 px-4 text-right">Isya</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E2D9]/70">
                  {weeklySchedule.map((row) => (
                    <tr
                      key={row.iso}
                      className={`hover:bg-[#F8F7F3]/70 ${row.isFriday ? 'bg-[#145338]/[0.04]' : ''}`}
                    >
                      <td className="py-3 px-4 font-medium text-[#181A18] whitespace-nowrap">
                        {row.label}
                        {row.isFriday && (
                          <span className="ml-2 text-xs text-[#145338] font-medium">
                            · Jumat
                          </span>
                        )}
                      </td>
                      {(['imsak', 'subuh', 'dzuhur', 'ashar', 'maghrib', 'isya'] as const).map(
                        (k) => {
                          const entry = row.times.find((t) => t.key === k);
                          return (
                            <td
                              key={k}
                              className={`py-3 px-3 font-mono tabular-nums text-right ${
                                k === 'isya' ? 'px-4' : ''
                              } text-[#181A18]`}
                            >
                              {entry?.time || '--:--'}
                            </td>
                          );
                        }
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Three Key Service Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Card 1: Dedicated Friday Bridge */}
          <div className="bg-white border border-[#E5E2D9] rounded-xl p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[#8C6A3E] mb-2">
                Halaman Khusus · Terpisah dari Jadwal Harian
              </p>
              <h3 className="font-serif text-xl font-semibold text-[#181A18]">
                Shalat Jumat Terdekat
              </h3>
              {featuredJumat ? (
                <div className="mt-4 space-y-2 text-sm">
                  <p className="font-medium text-[#145338]">
                    {formatIndonesianDate(featuredJumat.date)} · {featuredJumat.prayerTime} WIB
                  </p>
                  <p className="text-[#181A18] leading-snug">{featuredJumat.theme}</p>
                  <p className="text-xs text-[#5C625C]">
                    Khatib: {featuredJumat.khatib} · Imam: {featuredJumat.imam}
                  </p>
                </div>
              ) : (
                <p className="mt-3 text-sm text-[#5C625C]">
                  Lihat jadwal Khatib, Imam, Muadzin, dan tema khutbah Jumat 4 pekan mendatang.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onSelectTab('jumat')}
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#145338] hover:underline cursor-pointer"
            >
              <span>Buka Jadwal Khusus Jumat</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Card 2: Transparent Cash Summary */}
          <div className="bg-white border border-[#E5E2D9] rounded-xl p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[#5C625C] mb-2">
                Keuangan Infaq & Laporan Kas
              </p>
              <h3 className="font-serif text-xl font-semibold text-[#181A18]">
                Saldo Kas Masjid Saat Ini
              </h3>
              <p className="mt-4 font-mono text-3xl font-semibold text-[#145338] tabular-nums">
                {formatRupiah(balanceSummary.balance)}
              </p>
              <div className="mt-3 flex items-center gap-4 text-xs text-[#5C625C] tabular-nums">
                <span>Masuk: {formatRupiah(balanceSummary.income)}</span>
                <span aria-hidden="true">·</span>
                <span>Keluar: {formatRupiah(balanceSummary.expense)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab('infaq')}
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#145338] hover:underline cursor-pointer"
            >
              <Wallet className="w-4 h-4" />
              <span>Lihat Laporan Kas Transparan</span>
            </button>
          </div>

          {/* Card 3: Audio & Kajian HD Quick Access */}
          <div className="bg-white border border-[#E5E2D9] rounded-xl p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[#5C625C] mb-2">
                Media Dakwah & Audio MP3
              </p>
              <h3 className="font-serif text-xl font-semibold text-[#181A18]">
                Sholawat, Murottal & Kajian HD
              </h3>
              <p className="mt-4 text-sm text-[#5C625C] leading-relaxed">
                Putar murottal Surah Al-Kahfi khusus Jumat, sholawat penyejuk hati, serta ikuti
                siaran langsung kajian beresolusi tinggi.
              </p>
            </div>
            <div className="mt-6 flex items-center gap-4">
              <button
                type="button"
                onClick={() => onSelectTab('audio')}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#145338] hover:underline cursor-pointer"
              >
                <Headphones className="w-4 h-4" />
                <span>Putar Audio MP3</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('kajian')}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#181A18] hover:underline cursor-pointer"
              >
                <Play className="w-4 h-4 text-[#145338]" />
                <span>Kajian HD</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Latest Real-Time Announcements */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#181A18]">
              Pengumuman Jamaah Real-Time
            </h2>
            <p className="mt-1 text-sm text-[#5C625C]">
              Informasi resmi langsung dari pengurus takmir masjid
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenNotifications}
            className="text-sm font-medium text-[#145338] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Semua Pengumuman
          </button>
        </div>

        <div className="bg-white border border-[#E5E2D9] rounded-xl divide-y divide-[#E5E2D9]">
          {announcements.slice(0, 3).map((ann) => (
            <article key={ann.id} className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5 max-w-3xl">
                <div className="flex items-center gap-2 text-xs text-[#5C625C]">
                  <span className="font-medium text-[#145338]">
                    {CATEGORY_LABELS[ann.category] || 'Umum'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{ann.authorName}</span>
                </div>
                <h3 className="text-base sm:text-lg font-semibold text-[#181A18]">{ann.title}</h3>
                <p className="text-sm text-[#5C625C] leading-relaxed">{ann.message}</p>
              </div>
            </article>
          ))}
          {announcements.length === 0 && (
            <div className="p-8 text-center text-sm text-[#5C625C]">
              Belum ada pengumuman terbaru dari pengurus masjid.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
