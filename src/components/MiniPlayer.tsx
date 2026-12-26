import { Pause, Play, SkipForward, X } from 'lucide-react';
import type { AudioTrack } from '../types/mosque';

interface MiniPlayerProps {
  track: AudioTrack;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onNext: () => void;
  onOpenAudioTab: () => void;
  onClose: () => void;
}

export function MiniPlayer({
  track,
  isPlaying,
  onTogglePlay,
  onNext,
  onOpenAudioTab,
  onClose,
}: MiniPlayerProps) {
  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:w-96 z-40 bg-[#181A18] text-white rounded-xl border border-white/10 shadow-lg px-4 py-3 flex items-center gap-3">
      <button
        type="button"
        onClick={onTogglePlay}
        className="w-9 h-9 rounded-full bg-[#145338] text-white flex items-center justify-center shrink-0 hover:bg-[#1B6B49] transition-colors cursor-pointer"
        aria-label={isPlaying ? 'Jeda audio' : 'Putar audio'}
      >
        {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
      </button>

      <button
        type="button"
        onClick={onOpenAudioTab}
        className="min-w-0 flex-1 text-left cursor-pointer"
      >
        <p className="text-xs font-semibold truncate">{track.title}</p>
        <p className="text-[11px] text-white/70 truncate">{track.artist}</p>
      </button>

      <button
        type="button"
        onClick={onNext}
        className="p-1.5 text-white/80 hover:text-white transition-colors shrink-0 cursor-pointer"
        aria-label="Track berikutnya"
      >
        <SkipForward className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={onClose}
        className="p-1.5 text-white/60 hover:text-white transition-colors shrink-0 cursor-pointer"
        aria-label="Tutup pemutar mini"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
