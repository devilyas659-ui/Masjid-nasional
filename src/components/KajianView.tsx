import { useState } from 'react';
import { Bell, Calendar, ExternalLink, Play, Radio, User } from 'lucide-react';
import { KAJIAN_IMAGE } from '../lib/defaultData';
import { parseYouTubeEmbedUrl } from '../lib/prayerTimes';
import type { KajianStream } from '../types/mosque';

interface KajianViewProps {
  streams: KajianStream[];
  pushPermission: NotificationPermission | 'unsupported';
  onRequestPushPermission: () => void;
}

export function KajianView({
  streams,
  pushPermission,
  onRequestPushPermission,
}: KajianViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [qualityPreference, setQualityPreference] = useState<'1080p HD' | '720p HD' | 'Audio Only'>('1080p HD');

  const liveStream = streams.find((s) => s.isLive);
  const activeStream =
    streams.find((s) => s.id === selectedId) || liveStream || streams[0] || null;
  const embedUrl = activeStream ? parseYouTubeEmbedUrl(activeStream.streamUrl) : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10 pb-20">
      <div className="border-b border-[#E5E2D9] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#5C625C] mb-2">
            Siaran Langsung & Arsip Kajian · Kualitas HD
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#181A18]">
            Kajian Live Streaming HD
          </h1>
        </div>

        {pushPermission !== 'granted' && pushPermission !== 'unsupported' && (
          <button
            type="button"
            onClick={onRequestPushPermission}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#145338] rounded-lg hover:bg-[#0F402B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            <span>Ingatkan Saat Live</span>
          </button>
        )}
      </div>

      {/* Main Broadcast Stage */}
      {activeStream ? (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="aspect-video w-full rounded-xl overflow-hidden border border-[#E5E2D9] bg-[#181A18] relative">
              {embedUrl && qualityPreference !== 'Audio Only' ? (
                <iframe
                  src={embedUrl}
                  title={activeStream.title}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <>
                  <img
                    src={KAJIAN_IMAGE}
                    alt="Studio kajian live streaming Masjid Digital Surabaya"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/10 flex flex-col justify-between p-6 text-white">
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 text-xs font-medium bg-black/55 px-3 py-1.5 rounded-md">
                        {activeStream.isLive ? (
                          <>
                            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                            <span>Siaran Langsung · {activeStream.quality}</span>
                          </>
                        ) : (
                          <>
                            <Radio className="w-3.5 h-3.5" />
                            <span>Siap Siaran · {activeStream.quality}</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="max-w-xl">
                      <p className="text-xs text-white/80 mb-1">{activeStream.topic}</p>
                      <h2 className="font-serif text-xl sm:text-2xl font-semibold leading-snug">
                        {activeStream.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-white/85 mt-2">
                        {embedUrl
                          ? 'Mode Hemat Data (Audio Only) dipilih. Ganti ke 1080p HD atau 720p HD untuk menampilkan video.'
                          : 'Tautan YouTube Live HD dapat disematkan kapan saja oleh admin melalui Panel Admin.'}
                      </p>
                      {activeStream.streamUrl && activeStream.streamUrl.startsWith('https://') && (
                        <a
                          href={activeStream.streamUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-white text-[#181A18] rounded-lg hover:bg-[#F8F7F3] transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Buka Tautan Siaran</span>
                        </a>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Quality Selector & Metadata */}
            <div className="bg-white border border-[#E5E2D9] rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5E2D9] pb-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#5C625C] mb-1">
                    <span className="font-medium text-[#145338]">{activeStream.topic}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeStream.isLive ? 'Sedang Tayang' : 'Terjadwal'}</span>
                  </div>
                  <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#181A18]">
                    {activeStream.title}
                  </h2>
                </div>

                <div className="inline-flex items-center gap-1 p-1 bg-[#EFECE4] rounded-lg shrink-0">
                  {(['1080p HD', '720p HD', 'Audio Only'] as const).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setQualityPreference(q)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        qualityPreference === q
                          ? 'bg-white text-[#181A18] shadow-sm'
                          : 'text-[#5C625C] hover:text-[#181A18]'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#5C625C]">
                <span className="inline-flex items-center gap-1.5 text-[#181A18] font-medium">
                  <User className="w-4 h-4 text-[#145338]" />
                  {activeStream.speaker}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#145338]" />
                  {activeStream.scheduledAt}
                </span>
              </div>

              {activeStream.summary && (
                <p className="text-sm text-[#5C625C] leading-relaxed">{activeStream.summary}</p>
              )}
            </div>
          </div>

          {/* Schedule & Archive Sidebar */}
          <div className="lg:col-span-4 bg-white border border-[#E5E2D9] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5E2D9] bg-[#F8F7F3]">
              <h3 className="text-sm font-semibold text-[#181A18]">
                Jadwal Kajian & Arsip Siaran
              </h3>
            </div>
            <div className="divide-y divide-[#E5E2D9]">
              {streams.map((st) => {
                const isActive = activeStream.id === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSelectedId(st.id)}
                    className={`w-full text-left p-5 transition-colors cursor-pointer ${
                      isActive ? 'bg-[#145338]/[0.06]' : 'hover:bg-[#F8F7F3]'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs text-[#5C625C] mb-1">
                      <span className="font-medium text-[#145338]">
                        {st.isLive ? 'LIVE SEKARANG' : st.quality}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{st.topic}</span>
                    </div>
                    <p className="text-sm font-semibold text-[#181A18] leading-snug">
                      {st.title}
                    </p>
                    <p className="text-xs text-[#5C625C] mt-1.5">{st.speaker}</p>
                    <p className="inline-flex items-center gap-1 text-xs text-[#5C625C] mt-1">
                      <Play className="w-3 h-3 text-[#145338]" />
                      <span>{st.scheduledAt}</span>
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      ) : (
        <div className="bg-white border border-[#E5E2D9] rounded-xl p-10 text-center text-sm text-[#5C625C]">
          Belum ada jadwal kajian live yang ditambahkan.
        </div>
      )}
    </div>
  );
}
