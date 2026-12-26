import { Bell, BellRing, X } from 'lucide-react';
import type { Announcement } from '../types/mosque';

interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  announcements: Announcement[];
  pushPermission: NotificationPermission | 'unsupported';
  onRequestPushPermission: () => void;
}

const CATEGORY_LABEL: Record<Announcement['category'], string> = {
  penting: 'Penting',
  jumat: 'Khusus Jumat',
  kajian: 'Kajian Live',
  infaq: 'Laporan Infaq',
  umum: 'Pengumuman',
};

function formatTimeLabel(val: Announcement['createdAt']): string {
  if (!val) return 'Baru saja';
  let date: Date | null = null;
  if (typeof val === 'object' && 'toDate' in val && typeof val.toDate === 'function') {
    date = val.toDate();
  } else if (typeof val === 'object' && 'seconds' in val && typeof val.seconds === 'number') {
    date = new Date(val.seconds * 1000);
  } else if (typeof val === 'string' || typeof val === 'number') {
    date = new Date(val);
  }
  if (!date || Number.isNaN(date.getTime())) return 'Baru saja';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(date) + ' WIB';
}

export function NotificationsDrawer({
  isOpen,
  onClose,
  announcements,
  pushPermission,
  onRequestPushPermission,
}: NotificationsDrawerProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Pengumuman Jamaah">
      <div className="fixed inset-0 bg-black/35 backdrop-blur-[1px]" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md bg-[#F8F7F3] h-full border-l border-[#E5E2D9] flex flex-col">
        <div className="px-6 py-4 bg-white border-b border-[#E5E2D9] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BellRing className="w-5 h-5 text-[#145338]" />
            <h2 className="font-serif text-lg font-semibold text-[#181A18]">
              Notifikasi & Pengumuman
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#5C625C] hover:bg-[#F8F7F3] hover:text-[#181A18] cursor-pointer"
            aria-label="Tutup panel pengumuman"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Browser Push Opt-In Bar */}
        <div className="px-6 py-4 bg-[#145338]/[0.06] border-b border-[#E5E2D9]">
          {pushPermission === 'granted' ? (
            <p className="text-xs text-[#145338] font-medium">
              Notifikasi push perangkat aktif. Pengumuman baru dari takmir akan langsung muncul.
            </p>
          ) : pushPermission === 'denied' ? (
            <p className="text-xs text-[#9A3412]">
              Izin notifikasi diblokir browser. Anda tetap bisa memantau semua pengumuman real-time di sini.
            </p>
          ) : pushPermission === 'unsupported' ? (
            <p className="text-xs text-[#5C625C]">
              Peramban ini menampilkan pengumuman real-time langsung di dalam aplikasi.
            </p>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-[#181A18] leading-relaxed">
                Aktifkan notifikasi perangkat untuk info adzan, kajian live & Jumat.
              </p>
              <button
                type="button"
                onClick={onRequestPushPermission}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#145338] rounded-lg hover:bg-[#0F402B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Aktifkan</span>
              </button>
            </div>
          )}
        </div>

        {/* Real-Time Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {announcements.map((ann) => (
            <article
              key={ann.id}
              className="bg-white border border-[#E5E2D9] rounded-xl p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-[#5C625C]">
                <span className="font-medium text-[#145338]">
                  {CATEGORY_LABEL[ann.category] || 'Umum'}
                </span>
                <span className="tabular-nums">{formatTimeLabel(ann.createdAt)}</span>
              </div>
              <h3 className="text-sm font-semibold text-[#181A18] leading-snug">{ann.title}</h3>
              <p className="text-xs sm:text-sm text-[#5C625C] leading-relaxed">{ann.message}</p>
              <p className="text-xs text-[#8C6A3E]">Oleh {ann.authorName}</p>
            </article>
          ))}
          {announcements.length === 0 && (
            <div className="py-12 text-center text-sm text-[#5C625C]">
              Belum ada pengumuman yang dikirim.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
