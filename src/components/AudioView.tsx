import { useMemo, useState } from 'react';
import {
  Download,
  Pause,
  Play,
  Repeat,
  Search,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SHOLAWAT_COVER } from '../lib/defaultData';
import { formatSeconds } from '../lib/audioEngine';
import type { AudioCategory, AudioTrack } from '../types/mosque';

interface AudioViewProps {
  tracks: AudioTrack[];
  currentTrack: AudioTrack | null;
  isPlaying: boolean;
  isAmbientMode: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isLooping: boolean;
  audioError: string | null;
  onSelectTrack: (track: AudioTrack) => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (seconds: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleLoop: () => void;
}

const FILTER_OPTIONS: { id: 'all' | AudioCategory; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'sholawat', label: 'Sholawat' },
  { id: 'murottal', label: 'Murottal' },
  { id: 'adzan', label: 'Adzan' },
  { id: 'doa', label: 'Doa & Wirid' },
];

const CATEGORY_LABEL: Record<AudioCategory, string> = {
  sholawat: 'Sholawat',
  murottal: 'Murottal',
  adzan: 'Adzan',
  doa: 'Doa & Wirid',
};

export function AudioView({
  tracks,
  currentTrack,
  isPlaying,
  isAmbientMode,
  currentTime,
  duration,
  volume,
  isLooping,
  audioError,
  onSelectTrack,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onVolumeChange,
  onToggleLoop,
}: AudioViewProps) {
  const [filter, setFilter] = useState<'all' | AudioCategory>('all');
  const [query, setQuery] = useState('');

  const filteredTracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...tracks]
      .sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))
      .filter((t) => {
        if (filter !== 'all' && t.category !== filter) return false;
        if (!q) return true;
        return (
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          (t.description || '').toLowerCase().includes(q)
        );
      });
  }, [tracks, filter, query]);

  const active = currentTrack || filteredTracks[0] || tracks[0] || null;
  const effectiveDuration = duration > 0 ? duration : 240;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10 pb-20">
      <div className="border-b border-[#E5E2D9] pb-6">
        <p className="text-xs font-medium text-[#5C625C] mb-2">
          Perpustakaan Audio Islami · MP3 & Streaming
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#181A18]">
          Sholawat, Murottal & Adzan MP3
        </h1>
        <p className="mt-2 text-sm text-[#5C625C] max-w-2xl">
          Kumpulan bacaan Surah pilihan (Al-Kahfi khusus Jumat, Ar-Rahman, Yasin), sholawat, dan
          doa harian. Admin dapat menambahkan tautan MP3 baru langsung melalui Panel Admin.
        </p>
      </div>

      {/* Main Player Deck */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 bg-white border border-[#E5E2D9] rounded-xl p-6 space-y-6 lg:sticky lg:top-24">
          <div className="flex items-start gap-5">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-lg overflow-hidden border border-[#E5E2D9] bg-[#E8E4DA] shrink-0">
              <img
                src={SHOLAWAT_COVER}
                alt="Sampul audio sholawat dan murottal masjid"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-[#145338] mb-1">
                {active ? CATEGORY_LABEL[active.category] : 'Pemutar Audio'}
              </p>
              <h2 className="font-serif text-xl font-semibold text-[#181A18] leading-snug">
                {active ? active.title : 'Pilih Track Audio'}
              </h2>
              <p className="text-sm text-[#5C625C] mt-1">
                {active ? active.artist : 'Belum ada audio yang dipilih'}
              </p>
              {isAmbientMode && isPlaying && (
                <p className="text-xs text-[#8C6A3E] mt-2 leading-relaxed">
                  Mode audio iringan maqam aktif (tautan MP3 eksternal belum diisi atau tidak dapat
                  dijangkau).
                </p>
              )}
              {audioError && (
                <p className="text-xs text-[#8C6A3E] mt-2 leading-relaxed">{audioError}</p>
              )}
            </div>
          </div>

          {/* Progress Scrubber */}
          <div className="space-y-2">
            <input
              type="range"
              min={0}
              max={effectiveDuration}
              step={1}
              value={Math.min(currentTime, effectiveDuration)}
              onChange={(e) => onSeek(Number(e.target.value))}
              className="w-full accent-[#145338] cursor-pointer"
              aria-label="Posisi putar audio"
            />
            <div className="flex items-center justify-between text-xs font-mono text-[#5C625C] tabular-nums">
              <span>{formatSeconds(currentTime)}</span>
              <span>{duration > 0 ? formatSeconds(duration) : active?.duration || '00:00'}</span>
            </div>
          </div>

          {/* Transport Controls */}
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onToggleLoop}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                isLooping
                  ? 'bg-[#145338]/10 text-[#145338]'
                  : 'text-[#5C625C] hover:bg-[#F8F7F3] hover:text-[#181A18]'
              }`}
              aria-label="Ulangi lagu"
              title="Ulangi"
            >
              <Repeat className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onPrev}
                className="p-2.5 rounded-lg text-[#181A18] hover:bg-[#F8F7F3] transition-colors cursor-pointer"
                aria-label="Audio sebelumnya"
              >
                <SkipBack className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!currentTrack && active) {
                    onSelectTrack(active);
                  } else {
                    onTogglePlay();
                  }
                }}
                className="w-12 h-12 rounded-full bg-[#145338] text-white flex items-center justify-center hover:bg-[#0F402B] transition-colors cursor-pointer"
                aria-label={isPlaying ? 'Jeda' : 'Putar'}
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
              </button>
              <button
                type="button"
                onClick={onNext}
                className="p-2.5 rounded-lg text-[#181A18] hover:bg-[#F8F7F3] transition-colors cursor-pointer"
                aria-label="Audio berikutnya"
              >
                <SkipForward className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onVolumeChange(volume > 0 ? 0 : 0.7)}
                className="p-2 rounded-lg text-[#5C625C] hover:bg-[#F8F7F3] cursor-pointer"
                aria-label={volume === 0 ? 'Nyalakan suara' : 'Bisukan suara'}
              >
                {volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                className="w-16 accent-[#145338] cursor-pointer hidden sm:block"
                aria-label="Volume audio"
              />
            </div>
          </div>

          {active?.audioUrl && active.audioUrl.startsWith('https://') && (
            <div className="pt-4 border-t border-[#E5E2D9]">
              <a
                href={active.audioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs font-medium text-[#145338] hover:underline"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Buka / Unduh Sumber MP3</span>
              </a>
            </div>
          )}
        </div>

        {/* Track List */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {/* Segmented Filter Tabs */}
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#EFECE4] rounded-lg">
              {FILTER_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilter(opt.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === opt.id
                      ? 'bg-white text-[#181A18] shadow-sm'
                      : 'text-[#5C625C] hover:text-[#181A18]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="w-4 h-4 text-[#5C625C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari audio..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E5E2D9] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#145338]/25 focus:border-[#145338]"
              />
            </div>
          </div>

          <div className="bg-white border border-[#E5E2D9] rounded-xl divide-y divide-[#E5E2D9]">
            {filteredTracks.map((track, idx) => {
              const isSelected = currentTrack?.id === track.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onSelectTrack(track)}
                  className={`w-full text-left p-4 sm:p-5 flex items-center gap-4 transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#145338]/[0.06]' : 'hover:bg-[#F8F7F3]'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-[#145338] text-white'
                        : 'bg-[#F8F7F3] text-[#181A18] border border-[#E5E2D9]'
                    }`}
                  >
                    {isSelected && isPlaying ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4 ml-0.5" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs text-[#5C625C]">
                      <span className="font-mono">{String(idx + 1).padStart(2, '0')}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#145338] font-medium">
                        {CATEGORY_LABEL[track.category]}
                      </span>
                      {!track.audioUrl && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Pratinjau Maqam</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-sm sm:text-base font-semibold text-[#181A18] truncate mt-0.5">
                      {track.title}
                    </h3>
                    <p className="text-xs text-[#5C625C] truncate">{track.artist}</p>
                  </div>

                  <span className="font-mono text-xs text-[#5C625C] tabular-nums shrink-0">
                    {track.duration}
                  </span>
                </button>
              );
            })}

            {filteredTracks.length === 0 && (
              <div className="p-8 text-center text-sm text-[#5C625C]">
                Tidak ada audio yang sesuai dengan pencarian Anda.
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
