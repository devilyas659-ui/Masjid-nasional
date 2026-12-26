import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Check, Copy, Download, Search } from 'lucide-react';
import { INFAQ_IMAGE } from '../lib/defaultData';
import { formatRupiah } from '../lib/prayerTimes';
import type { FinanceTransaction, MasjidSettings } from '../types/mosque';

interface InfaqViewProps {
  settings: MasjidSettings;
  transactions: FinanceTransaction[];
}

export function InfaqView({ settings, transactions }: InfaqViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [search, setSearch] = useState('');
  const [copiedAccount, setCopiedAccount] = useState<string | null>(null);

  const sortedTx = useMemo(
    () => [...transactions].sort((a, b) => b.date.localeCompare(a.date)),
    [transactions]
  );

  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of sortedTx) {
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    }
    return {
      income,
      expense,
      balance: income - expense,
      count: sortedTx.length,
    };
  }, [sortedTx]);

  const monthlyChartData = useMemo(() => {
    const map = new Map<string, { month: string; pemasukan: number; pengeluaran: number }>();
    for (const tx of sortedTx) {
      const key = tx.date.slice(0, 7); // YYYY-MM
      if (!map.has(key)) {
        const [y, m] = key.split('-');
        const label = new Intl.DateTimeFormat('id-ID', {
          month: 'short',
          year: '2-digit',
          timeZone: 'UTC',
        }).format(new Date(Date.UTC(Number(y), Number(m) - 1, 1)));
        map.set(key, { month: label, pemasukan: 0, pengeluaran: 0 });
      }
      const entry = map.get(key)!;
      if (tx.type === 'income') entry.pemasukan += tx.amount;
      else entry.pengeluaran += tx.amount;
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => v);
  }, [sortedTx]);

  const categoryTotals = useMemo(() => {
    const map = new Map<string, { category: string; type: 'income' | 'expense'; total: number }>();
    for (const tx of sortedTx) {
      const key = `${tx.type}-${tx.category}`;
      const prev = map.get(key);
      if (prev) prev.total += tx.amount;
      else map.set(key, { category: tx.category, type: tx.type, total: tx.amount });
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [sortedTx]);

  const filteredTx = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedTx.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (!q) return true;
      return (
        tx.title.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        tx.sourceLabel.toLowerCase().includes(q)
      );
    });
  }, [sortedTx, typeFilter, search]);

  const handleCopy = (accountNumber: string, label: string) => {
    navigator.clipboard
      ?.writeText(accountNumber.replace(/\s+/g, ''))
      .then(() => {
        setCopiedAccount(label);
        setTimeout(() => setCopiedAccount(null), 2000);
      })
      .catch(() => {});
  };

  const handleExportCsv = () => {
    const headers = ['Tanggal', 'Jenis', 'Kategori', 'Uraian', 'Sumber/Tujuan', 'Nominal (IDR)', 'Catatan'];
    const rows = filteredTx.map((tx) => [
      tx.date,
      tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
      `"${tx.category.replace(/"/g, '""')}"`,
      `"${tx.title.replace(/"/g, '""')}"`,
      `"${tx.sourceLabel.replace(/"/g, '""')}"`,
      String(tx.amount),
      `"${(tx.notes || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-kas-masjid-surabaya-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10 pb-20">
      <div className="border-b border-[#E5E2D9] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#5C625C] mb-2">
            Akuntabilitas Publik · Transparansi Umat
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#181A18]">
            Manajemen Infaq & Laporan Kas
          </h1>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#181A18] bg-white border border-[#E5E2D9] rounded-lg hover:bg-[#EFECE4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#145338]" />
          <span>Unduh Laporan CSV</span>
        </button>
      </div>

      {/* 4-Column KPI Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#145338] text-white rounded-xl p-6 border border-[#145338]">
          <p className="text-xs text-white/80 mb-2">Saldo Kas Saat Ini</p>
          <p className="font-mono text-2xl font-semibold tabular-nums">
            {formatRupiah(summary.balance)}
          </p>
        </div>
        <div className="bg-white rounded-xl p-6 border border-[#E5E2D9]">
          <p className="text-xs text-[#5C625C] mb-2">Total Pemasukan</p>
          <p className="font-mono text-2xl font-semibold text-[#145338] tabular-nums">
            {formatRupiah(summary.income)}
          </p>
        </div>
        <div className="bg-white rounded-xl p-6 border border-[#E5E2D9]">
          <p className="text-xs text-[#5C625C] mb-2">Total Pengeluaran</p>
          <p className="font-mono text-2xl font-semibold text-[#9A3412] tabular-nums">
            {formatRupiah(summary.expense)}
          </p>
        </div>
        <div className="bg-white rounded-xl p-6 border border-[#E5E2D9]">
          <p className="text-xs text-[#5C625C] mb-2">Jumlah Catatan Kas</p>
          <p className="font-mono text-2xl font-semibold text-[#181A18] tabular-nums">
            {summary.count} transaksi
          </p>
        </div>
      </section>

      {/* Chart + Category Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#E5E2D9] rounded-xl p-6">
          <div className="mb-4">
            <h2 className="font-serif text-xl font-semibold text-[#181A18]">
              Grafik Arus Kas Bulanan
            </h2>
            <p className="text-xs text-[#5C625C] mt-1">
              Perbandingan pemasukan dan pengeluaran dana kas masjid
            </p>
          </div>

          {monthlyChartData.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyChartData} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EAE6DC" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12, fill: '#5C625C' }}
                    axisLine={{ stroke: '#E5E2D9' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#5C625C' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${Math.round(Number(v) / 1000000)}jt`}
                  />
                  <Tooltip
                    formatter={(val) => formatRupiah(Number(val))}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E5E2D9',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="pemasukan" name="Pemasukan" fill="#145338" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="pengeluaran" name="Pengeluaran" fill="#B45309" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-sm text-[#5C625C]">
              Belum ada data grafik kas.
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E5E2D9] rounded-xl p-6">
          <h2 className="font-serif text-xl font-semibold text-[#181A18] mb-4">
            Ringkasan per Kategori
          </h2>
          <div className="divide-y divide-[#E5E2D9] max-h-64 overflow-y-auto pr-1">
            {categoryTotals.map((cat) => (
              <div
                key={`${cat.type}-${cat.category}`}
                className="py-3 flex items-center justify-between gap-3 text-sm"
              >
                <div>
                  <p className="font-medium text-[#181A18]">{cat.category}</p>
                  <p className="text-xs text-[#5C625C]">
                    {cat.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                  </p>
                </div>
                <span
                  className={`font-mono font-medium tabular-nums ${
                    cat.type === 'income' ? 'text-[#145338]' : 'text-[#9A3412]'
                  }`}
                >
                  {cat.type === 'income' ? '+' : '-'}
                  {formatRupiah(cat.total)}
                </span>
              </div>
            ))}
            {categoryTotals.length === 0 && (
              <p className="py-8 text-center text-sm text-[#5C625C]">Belum ada transaksi.</p>
            )}
          </div>
        </div>
      </section>

      {/* Transparent Ledger Table */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="font-serif text-2xl font-semibold text-[#181A18]">
            Buku Kas Transparan
          </h2>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-[#EFECE4] rounded-lg">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'income', label: 'Pemasukan' },
                  { id: 'expense', label: 'Pengeluaran' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTypeFilter(opt.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    typeFilter === opt.id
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
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari transaksi..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E5E2D9] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#145338]/25 focus:border-[#145338]"
              />
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#E5E2D9] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8F7F3] border-b border-[#E5E2D9] text-left text-xs font-medium text-[#5C625C]">
                <tr>
                  <th className="py-3.5 px-4">Tanggal</th>
                  <th className="py-3.5 px-4">Uraian & Keterangan</th>
                  <th className="py-3.5 px-4">Kategori</th>
                  <th className="py-3.5 px-4">Sumber / Tujuan</th>
                  <th className="py-3.5 px-4 text-right">Nominal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E2D9]">
                {filteredTx.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#F8F7F3]/60">
                    <td className="py-3.5 px-4 font-mono text-xs text-[#5C625C] tabular-nums whitespace-nowrap">
                      {tx.date}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-[#181A18]">{tx.title}</p>
                      {tx.notes && (
                        <p className="text-xs text-[#5C625C] mt-0.5">{tx.notes}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#5C625C] whitespace-nowrap">
                      {tx.category}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#5C625C] whitespace-nowrap">
                      {tx.sourceLabel}
                    </td>
                    <td
                      className={`py-3.5 px-4 font-mono font-semibold text-right tabular-nums whitespace-nowrap ${
                        tx.type === 'income' ? 'text-[#145338]' : 'text-[#9A3412]'
                      }`}
                    >
                      {tx.type === 'income' ? '+ ' : '- '}
                      {formatRupiah(tx.amount)}
                    </td>
                  </tr>
                ))}
                {filteredTx.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-sm text-[#5C625C]">
                      Tidak ada catatan transaksi pada filter ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Official Infaq & Wakaf Transfer Info */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch pt-4">
        <div className="lg:col-span-5 rounded-xl overflow-hidden border border-[#E5E2D9] bg-[#E8E4DA] min-h-[240px]">
          <img
            src={INFAQ_IMAGE}
            alt="Penyaluran paket sembako hasil infaq jamaah di halaman masjid"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-7 bg-white border border-[#E5E2D9] rounded-xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#8C6A3E] mb-2">Salurkan Infaq & Sedekah</p>
            <h2 className="font-serif text-2xl font-semibold text-[#181A18]">
              Rekening Resmi Takmir Masjid
            </h2>
            <p className="mt-2 text-sm text-[#5C625C] leading-relaxed">
              Setiap infaq yang masuk dicatat secara berkala oleh bendahara takmir dan dilaporkan
              secara terbuka di buku kas di atas.
            </p>

            <div className="mt-6 space-y-4">
              <div className="border border-[#E5E2D9] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#5C625C]">{settings.bankName}</p>
                  <p className="font-mono text-lg font-semibold text-[#181A18] tabular-nums mt-0.5">
                    {settings.bankAccountNumber}
                  </p>
                  <p className="text-xs text-[#5C625C] mt-0.5">
                    a.n. {settings.bankAccountHolder}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(settings.bankAccountNumber, 'primary')}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#145338] rounded-lg hover:bg-[#0F402B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedAccount === 'primary' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin Nomor</span>
                    </>
                  )}
                </button>
              </div>

              {settings.secondaryBankName && settings.secondaryBankAccountNumber && (
                <div className="border border-[#E5E2D9] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#5C625C]">{settings.secondaryBankName}</p>
                    <p className="font-mono text-lg font-semibold text-[#181A18] tabular-nums mt-0.5">
                      {settings.secondaryBankAccountNumber}
                    </p>
                    <p className="text-xs text-[#5C625C] mt-0.5">
                      a.n. {settings.bankAccountHolder}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(settings.secondaryBankAccountNumber || '', 'secondary')}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#181A18] bg-[#F8F7F3] border border-[#E5E2D9] rounded-lg hover:bg-[#EFECE4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedAccount === 'secondary' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#145338]" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Salin Nomor</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
