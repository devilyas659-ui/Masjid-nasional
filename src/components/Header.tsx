import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { ActiveTab } from '../types/mosque';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  isAdmin: boolean;
}

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'jumat', label: 'Jumat' },
  { id: 'audio', label: 'Audio MP3' },
  { id: 'infaq', label: 'Infaq & Kas' },
  { id: 'kajian', label: 'Kajian HD' },
];

export function Header({ activeTab, onSelectTab, isAdmin }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (id: ActiveTab) => {
    onSelectTab(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F8F7F3]/95 backdrop-blur-sm border-b border-[#E5E2D9]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleNav('beranda')}
          className="font-serif text-lg sm:text-xl font-semibold tracking-tight text-[#181A18] hover:text-[#145338] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Masjid Digital Surabaya
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5C625C]" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-[#145338] font-semibold'
                    : 'text-[#5C625C] hover:text-[#181A18]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="block absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[#145338]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action button */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('admin')}
            className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'admin'
                ? 'bg-[#0F402B] text-white'
                : 'bg-[#145338] text-white hover:bg-[#0F402B]'
            }`}
          >
            {isAdmin ? 'Kelola Admin' : 'Panel Admin'}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg text-[#181A18] hover:bg-[#EFECE4] transition-colors cursor-pointer"
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive mobile drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E5E2D9] bg-[#F8F7F3] px-4 py-3">
          <nav className="flex flex-col divide-y divide-[#E5E2D9]/70">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`py-3 text-left text-sm font-medium transition-colors cursor-pointer ${
                  activeTab === item.id ? 'text-[#145338] font-semibold' : 'text-[#181A18]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
