import { useState } from 'react';
import { Check, Copy, Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'default' | 'subtle';
  onCopied?: (msg: string) => void;
}

export function PWAInstallButton({ variant = 'default', onCopied }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  const installUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const handleCopyLink = () => {
    if (!installUrl) return;
    navigator.clipboard
      ?.writeText(installUrl)
      .then(() => {
        setCopied(true);
        onCopied?.('Link install aplikasi berhasil disalin.');
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {});
  };

  if (isInstalled) {
    return null;
  }

  const buttonClasses =
    variant === 'default'
      ? 'inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#145338] rounded-lg hover:bg-[#0F402B] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
      : 'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#145338] bg-[#145338]/10 rounded-lg hover:bg-[#145338]/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer';

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (isInstallable) {
            install();
          } else {
            setShowGuide(true);
          }
        }}
        className={buttonClasses}
      >
        <Download className="w-4 h-4" />
        <span>Install Aplikasi</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Cara Install Aplikasi"
        >
          <div className="w-full max-w-md bg-white border border-[#E5E2D9] rounded-xl p-6 space-y-5 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#145338]/10 text-[#145338] flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-semibold text-[#181A18]">
                    Install Masjid Digital Surabaya
                  </h3>
                  <p className="text-xs text-[#5C625C]">
                    Pasang di layar utama HP atau komputer
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg text-[#5C625C] hover:bg-[#F8F7F3] cursor-pointer"
                aria-label="Tutup panduan install"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-sm text-[#181A18] leading-relaxed list-decimal list-inside">
                <li>
                  Ketuk tombol <span className="inline-flex items-center gap-1 font-semibold"><Share className="w-3.5 h-3.5" /> Bagikan</span> di Safari.
                </li>
                <li>
                  Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama</strong>.
                </li>
                <li>
                  Ketuk <strong>Tambah</strong> — aplikasi siap dibuka tanpa browser.
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-sm text-[#181A18] leading-relaxed list-decimal list-inside">
                <li>
                  Buka link aplikasi ini langsung di <strong>Chrome / Edge</strong> (bukan di dalam preview).
                </li>
                <li>
                  Ketuk menu titik tiga atau ikon <strong>Install</strong> di bilah alamat.
                </li>
                <li>
                  Pilih <strong>Install Aplikasi / Tambahkan ke Layar Utama</strong>.
                </li>
              </ol>
            )}

            <div className="pt-3 border-t border-[#E5E2D9] space-y-2">
              <p className="text-xs font-medium text-[#5C625C]">Link Install Langsung</p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={installUrl}
                  className="flex-1 min-w-0 px-3 py-2 text-xs font-mono bg-[#F8F7F3] border border-[#E5E2D9] rounded-lg text-[#181A18]"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#145338] rounded-lg hover:bg-[#0F402B] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Tersalin' : 'Salin'}</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 text-sm font-medium text-[#181A18] bg-[#F8F7F3] border border-[#E5E2D9] rounded-lg hover:bg-[#EFECE4] cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </>
  );
}
