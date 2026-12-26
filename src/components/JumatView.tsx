import { Calendar, Clock, Headphones, MapPin, User } from 'lucide-react';
import { JUMAT_IMAGE } from '../lib/defaultData';
import { formatIndonesianDate } from '../lib/prayerTimes';
import type { ActiveTab, JumatSchedule, MasjidSettings } from '../types/mosque';

interface JumatViewProps {
  settings: MasjidSettings;
  schedules: JumatSchedule[];
  fridayDzuhurTime: string;
  onSelectTab: (tab: ActiveTab) => void;
  onPlayAlKahfi: () => void;
}

export function JumatView({
  settings,
  schedules,
  fridayDzuhurTime,
  onSelectTab,
  onPlayAlKahfi,
}: JumatViewProps) {
  const sorted = [...schedules].sort((a, b) => a.date.localeCompare(b.date));
  const featured = sorted.find((s) => s.isFeatured) || sorted[0];
  const upcomingList = sorted.filter((s) => s.id !== featured?.id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-12 pb-16">
      {/* Header */}
      <div className="border-b border-[#E5E2D9] pb-6">
        <p className="text-xs font-medium text-[#8C6A3E] mb-2">
          Jadwal Khusus Jumat · Terpisah dari Jadwal Sholat Harian
        </p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#181A18] text-balance">
            Khutbah & Shalat Jumat
          </h1>
          <p className="text-sm text-[#5C625C] max-w-md">
            Daftar petugas Khatib, Imam, Muadzin, Bilal, serta tema khutbah resmi di{' '}
            {settings.name}.
          </p>
        </div>
      </div>

      {/* Featured Friday Spotlight */}
      {featured ? (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 rounded-xl overflow-hidden border border-[#E5E2D9] bg-[#E8E4DA] min-h-[260px]">
            <img
              src={JUMAT_IMAGE}
              alt="Ruang utama masjid dan mimbar kayu untuk pelaksanaan Shalat Jumat"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="lg:col-span-6 bg-white border border-[#E5E2D9] rounded-xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C625C] mb-3">
                <span className="font-medium text-[#145338]">Jumat Terdekat</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatIndonesianDate(featured.date)}</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#181A18] leading-snug text-balance">
                {featured.theme}
              </h2>
              {featured.summary && (
                <p className="mt-4 text-sm text-[#5C625C] leading-relaxed">{featured.summary}</p>
              )}

              <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 pt-6 border-t border-[#E5E2D9] text-sm">
                <div>
                  <dt className="text-xs text-[#5C625C] mb-0.5">Khatib</dt>
                  <dd className="font-semibold text-[#181A18]">{featured.khatib}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5C625C] mb-0.5">Imam Shalat</dt>
                  <dd className="font-semibold text-[#181A18]">{featured.imam}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5C625C] mb-0.5">Muadzin</dt>
                  <dd className="font-medium text-[#181A18]">{featured.muadzin}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5C625C] mb-0.5">Bilal / Muroqi</dt>
                  <dd className="font-medium text-[#181A18]">{featured.bilal || 'Pengurus Takmir'}</dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 pt-5 border-t border-[#E5E2D9] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4 text-sm">
                <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#145338] tabular-nums">
                  <Clock className="w-4 h-4" />
                  {featured.prayerTime || fridayDzuhurTime} WIB
                </span>
                <span className="text-xs text-[#5C625C]">
                  {featured.hallInfo || `${settings.address}, ${settings.district}`}
                </span>
              </div>
              <button
                type="button"
                onClick={onPlayAlKahfi}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#145338] rounded-lg hover:bg-[#0F402B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Headphones className="w-4 h-4" />
                <span>Putar Al-Kahfi</span>
              </button>
            </div>
          </div>
        </section>
      ) : (
        <div className="bg-white border border-[#E5E2D9] rounded-xl p-10 text-center">
          <p className="text-sm text-[#5C625C]">
            Jadwal khusus Jumat belum ditambahkan. Admin dapat menambahkannya di Panel Admin.
          </p>
        </div>
      )}

      {/* Upcoming Fridays List */}
      <section>
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#181A18]">
              Jadwal Jumat Pekan-Pekan Mendatang
            </h2>
            <p className="mt-1 text-sm text-[#5C625C]">
              Perkiraan waktu adzan Jumat Kota Surabaya: sekitar{' '}
              <span className="font-mono font-medium text-[#181A18] tabular-nums">
                {fridayDzuhurTime} WIB
              </span>
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#E5E2D9] rounded-xl divide-y divide-[#E5E2D9]">
          {(upcomingList.length > 0 ? upcomingList : sorted).map((item) => (
            <article
              key={item.id}
              className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-start hover:bg-[#F8F7F3]/60 transition-colors"
            >
              <div className="md:col-span-3 space-y-1">
                <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#145338]">
                  <Calendar className="w-4 h-4" />
                  <span>{formatIndonesianDate(item.date)}</span>
                </p>
                <p className="text-xs font-mono text-[#5C625C] tabular-nums pl-5">
                  Pukul {item.prayerTime} WIB
                </p>
              </div>
              <div className="md:col-span-5 space-y-1">
                <h3 className="text-base font-semibold text-[#181A18] leading-snug">
                  {item.theme}
                </h3>
                {item.hallInfo && (
                  <p className="inline-flex items-center gap-1.5 text-xs text-[#5C625C]">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.hallInfo}</span>
                  </p>
                )}
              </div>
              <div className="md:col-span-4 space-y-1 text-xs sm:text-sm text-[#5C625C]">
                <p className="inline-flex items-center gap-1.5 text-[#181A18]">
                  <User className="w-3.5 h-3.5 text-[#145338] shrink-0" />
                  <span>Khatib: {item.khatib}</span>
                </p>
                <p className="pl-5">Imam: {item.imam}</p>
                <p className="pl-5">Muadzin: {item.muadzin}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Sunnah & Adab Hari Jumat */}
      <section className="border-t border-[#E5E2D9] pt-10">
        <h2 className="font-serif text-2xl font-semibold text-[#181A18] mb-6">
          Sunnah & Adab Menyambut Hari Jumat
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              num: '01.',
              title: 'Membaca Surah Al-Kahfi',
              desc: 'Dianjurkan sejak malam Jumat hingga sebelum terbenam matahari di hari Jumat.',
            },
            {
              num: '02.',
              title: 'Mandi & Memakai Wewangian',
              desc: 'Membersihkan diri, memotong kuku, mengenakan pakaian terbaik dan rapi.',
            },
            {
              num: '03.',
              title: 'Datang Lebih Awal',
              desc: 'Mengisi shaf terdepan serta menjaga ketenangan saat khatib menyampaikan khutbah.',
            },
            {
              num: '04.',
              title: 'Perbanyak Sholawat & Infaq',
              desc: 'Menghidupkan lisan dengan sholawat kepada Nabi dan berbagi untuk sesama.',
            },
          ].map((adab) => (
            <div key={adab.num} className="space-y-2">
              <p className="font-mono text-xs font-medium text-[#8C6A3E]">{adab.num}</p>
              <h3 className="text-base font-semibold text-[#181A18]">{adab.title}</h3>
              <p className="text-sm text-[#5C625C] leading-relaxed">{adab.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onSelectTab('audio')}
            className="px-4 py-2 text-sm font-medium text-[#145338] bg-[#145338]/10 rounded-lg hover:bg-[#145338]/15 transition-colors cursor-pointer"
          >
            Buka Koleksi Sholawat & Murottal MP3
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('infaq')}
            className="px-4 py-2 text-sm font-medium text-[#181A18] bg-white border border-[#E5E2D9] rounded-lg hover:bg-[#EFECE4] transition-colors cursor-pointer"
          >
            Infaq Jumat Berkah
          </button>
        </div>
      </section>
    </div>
  );
}
