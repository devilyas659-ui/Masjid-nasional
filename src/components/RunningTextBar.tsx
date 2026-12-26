import { Volume2 } from 'lucide-react';
import { formatIndonesianDate, formatRupiah } from '../lib/prayerTimes';
import type {
  Announcement,
  JumatSchedule,
  KajianStream,
  MasjidSettings,
  PrayerTimeEntry,
} from '../types/mosque';

interface RunningTextBarProps {
  settings: MasjidSettings;
  nextPrayer: PrayerTimeEntry;
  countdownText: string;
  featuredJumat: JumatSchedule | undefined;
  liveKajian: KajianStream | undefined;
  latestAnnouncement: Announcement | undefined;
  balance: number;
  activeAdzanPrayer: PrayerTimeEntry | null;
  isTestAdzanAlert: boolean;
  onTestAdzanClick: () => void;
  onDismissTestAdzan: () => void;
}

export function RunningTextBar({
  settings,
  nextPrayer,
  countdownText,
  featuredJumat,
  liveKajian,
  latestAnnouncement,
  balance,
  activeAdzanPrayer,
  isTestAdzanAlert,
  onTestAdzanClick,
  onDismissTestAdzan,
}: RunningTextBarProps) {
  const isAdzanMode = Boolean(activeAdzanPrayer) || isTestAdzanAlert;
  const adzanPrayerLabel = activeAdzanPrayer?.label || nextPrayer.label;
  const adzanPrayerTime = activeAdzanPrayer?.time || nextPrayer.time;

  if (isAdzanMode) {
    const adzanMessage = `WAKTUNYA ADZAN ${adzanPrayerLabel.toUpperCase()} (${adzanPrayerTime} WIB)${
      isTestAdzanAlert && !activeAdzanPrayer ? ' [SIMULASI]' : ''
    }   ·   Telah masuk waktu sholat ${adzanPrayerLabel} untuk wilayah Kota Surabaya — Harap tenangkan suasana & bersiap menuju masjid.`;

    return (
      <div
        role="status"
        aria-live="assertive"
        className="w-full text-white border-b border-black/15 animate-adzan-bar"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-10 flex items-center gap-3 overflow-hidden">
          <Volume2 className="w-4 h-4 shrink-0 text-[#FDE68A] animate-adzan-blink" />
          <div className="flex-1 min-w-0 overflow-hidden">
            <div className="animate-masjid-marquee text-xs sm:text-sm font-semibold tracking-wide text-[#FEF3C7]">
              <span className="shrink-0 pr-16 whitespace-nowrap animate-adzan-blink">
                {adzanMessage}
              </span>
              <span className="shrink-0 pr-16 whitespace-nowrap animate-adzan-blink" aria-hidden="true">
                {adzanMessage}
              </span>
            </div>
          </div>
          {isTestAdzanAlert && !activeAdzanPrayer && (
            <button
              type="button"
              onClick={onDismissTestAdzan}
              className="text-xs font-medium text-white/95 hover:text-white underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Selesai
            </button>
          )}
        </div>
      </div>
    );
  }

  const segments: string[] = [
    `Selamat datang di ${settings.name} (${settings.district}, Surabaya)`,
    `Sholat berikutnya: ${nextPrayer.label} ${nextPrayer.time} WIB (dalam ${countdownText})`,
  ];

  if (liveKajian?.isLive) {
    segments.push(
      `Siaran Langsung Kajian HD Sedang Tayang: ${liveKajian.title} bersama ${liveKajian.speaker}`
    );
  }

  if (featuredJumat) {
    segments.push(
      `Jadwal Jumat (${formatIndonesianDate(featuredJumat.date)} · ${featuredJumat.prayerTime} WIB): Khatib ${featuredJumat.khatib} · Tema "${featuredJumat.theme}"`
    );
  }

  if (latestAnnouncement) {
    segments.push(`Pengumuman: ${latestAnnouncement.title} — ${latestAnnouncement.message}`);
  }

  segments.push(`Saldo Kas Transparan Saat Ini: ${formatRupiah(balance)}`);

  const marqueeText = segments.join('   ·   ');

  return (
    <div className="w-full bg-[#145338] text-white border-b border-[#0F402B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-10 flex items-center gap-4 overflow-hidden">
        <span className="hidden sm:inline-block text-xs font-medium text-[#E5E2D9] whitespace-nowrap shrink-0 pr-3 border-r border-white/20">
          Info Masjid
        </span>

        <div className="flex-1 min-w-0 overflow-hidden marquee-viewport">
          <div className="animate-masjid-marquee text-xs sm:text-[13px] font-medium text-white/95">
            <span className="shrink-0 pr-16 whitespace-nowrap">{marqueeText}</span>
            <span className="shrink-0 pr-16 whitespace-nowrap" aria-hidden="true">
              {marqueeText}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onTestAdzanClick}
          className="text-xs font-medium text-[#FDE68A] hover:text-white transition-colors whitespace-nowrap shrink-0 pl-3 border-l border-white/20 cursor-pointer"
          title="Uji tampilan teks berkedip & suara saat waktu adzan"
        >
          Uji Kedip Adzan
        </button>
      </div>
    </div>
  );
}
