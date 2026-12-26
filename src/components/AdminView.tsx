import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  BellRing,
  Calendar,
  Database,
  Headphones,
  LogOut,
  Plus,
  Radio,
  Settings,
  ShieldCheck,
  Trash2,
  Wallet,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  DEFAULT_ANNOUNCEMENTS,
  DEFAULT_AUDIO_TRACKS,
  DEFAULT_FINANCE_TRANSACTIONS,
  DEFAULT_JUMAT_SCHEDULES,
  DEFAULT_KAJIAN_STREAMS,
  DEFAULT_SETTINGS,
} from '../lib/defaultData';
import { formatRupiah, isValidSafeUrl } from '../lib/prayerTimes';
import {
  type Announcement,
  type AnnouncementCategory,
  type AudioCategory,
  type AudioTrack,
  type FinanceTransaction,
  type JumatSchedule,
  type KajianStream,
  type MasjidSettings,
  type StreamQuality,
  type TransactionType,
} from '../types/mosque';

type AdminSubTab =
  | 'overview'
  | 'finance'
  | 'jumat'
  | 'kajian'
  | 'audio'
  | 'notify'
  | 'settings';

interface AdminViewProps {
  user: User | null;
  isAdmin: boolean;
  authLoading: boolean;
  hasFirestoreData: boolean;
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  settings: MasjidSettings;
  jumatSchedules: JumatSchedule[];
  audioTracks: AudioTrack[];
  transactions: FinanceTransaction[];
  kajianStreams: KajianStream[];
  announcements: Announcement[];
  onStatusMessage: (msg: string) => void;
}

function makeDocId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function AdminView({
  user,
  isAdmin,
  authLoading,
  hasFirestoreData,
  onGoogleSignIn,
  onSignOut,
  settings,
  jumatSchedules,
  audioTracks,
  transactions,
  kajianStreams,
  announcements,
  onStatusMessage,
}: AdminViewProps) {
  const [subTab, setSubTab] = useState<AdminSubTab>('overview');
  const [busy, setBusy] = useState(false);

  // Finance form
  const [txDate, setTxDate] = useState(new Date().toISOString().slice(0, 10));
  const [txType, setTxType] = useState<TransactionType>('income');
  const [txCategory, setTxCategory] = useState('Infaq Jumat');
  const [txTitle, setTxTitle] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txSource, setTxSource] = useState('Jamaah Masjid');
  const [txNotes, setTxNotes] = useState('');

  // Jumat form
  const [jmDate, setJmDate] = useState(new Date().toISOString().slice(0, 10));
  const [jmTime, setJmTime] = useState('11:42');
  const [jmKhatib, setJmKhatib] = useState('');
  const [jmImam, setJmImam] = useState('');
  const [jmMuadzin, setJmMuadzin] = useState('');
  const [jmBilal, setJmBilal] = useState('');
  const [jmTheme, setJmTheme] = useState('');
  const [jmSummary, setJmSummary] = useState('');
  const [jmHallInfo, setJmHallInfo] = useState('Ruang Utama Lt. 1 & Serambi');
  const [jmFeatured, setJmFeatured] = useState(true);

  // Kajian form
  const [kjTitle, setKjTitle] = useState('');
  const [kjSpeaker, setKjSpeaker] = useState('');
  const [kjTopic, setKjTopic] = useState('Tafsir & Fiqih');
  const [kjSchedule, setKjSchedule] = useState('');
  const [kjQuality, setKjQuality] = useState<StreamQuality>('1080p HD');
  const [kjUrl, setKjUrl] = useState('');
  const [kjIsLive, setKjIsLive] = useState(false);
  const [kjSummary, setKjSummary] = useState('');

  // Audio form
  const [auTitle, setAuTitle] = useState('');
  const [auArtist, setAuArtist] = useState('');
  const [auCategory, setAuCategory] = useState<AudioCategory>('sholawat');
  const [auDuration, setAuDuration] = useState('04:30');
  const [auUrl, setAuUrl] = useState('');
  const [auDesc, setAuDesc] = useState('');

  // Notification form
  const [anTitle, setAnTitle] = useState('');
  const [anMessage, setAnMessage] = useState('');
  const [anCategory, setAnCategory] = useState<AnnouncementCategory>('penting');
  const [anAuthor, setAnAuthor] = useState('Pengurus Takmir Masjid');

  // Settings form
  const [stForm, setStForm] = useState<MasjidSettings>(settings);

  const handleSeedInitialData = async () => {
    if (!user || !isAdmin) return;
    setBusy(true);
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'settings', 'masjid'), {
        name: DEFAULT_SETTINGS.name.slice(0, 120),
        address: DEFAULT_SETTINGS.address.slice(0, 240),
        district: DEFAULT_SETTINGS.district.slice(0, 80),
        city: DEFAULT_SETTINGS.city.slice(0, 80),
        bankName: DEFAULT_SETTINGS.bankName.slice(0, 80),
        bankAccountNumber: DEFAULT_SETTINGS.bankAccountNumber.slice(0, 40),
        bankAccountHolder: DEFAULT_SETTINGS.bankAccountHolder.slice(0, 120),
        secondaryBankName: (DEFAULT_SETTINGS.secondaryBankName || '').slice(0, 80),
        secondaryBankAccountNumber: (DEFAULT_SETTINGS.secondaryBankAccountNumber || '').slice(0, 40),
        offsetSubuh: 0,
        offsetDzuhur: 0,
        offsetAshar: 0,
        offsetMaghrib: 0,
        offsetIsya: 0,
        welcomeNote: (DEFAULT_SETTINGS.welcomeNote || '').slice(0, 360),
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });

      DEFAULT_JUMAT_SCHEDULES.forEach((j) => {
        batch.set(doc(db, 'jumat_schedules', j.id), {
          date: j.date,
          prayerTime: j.prayerTime,
          khatib: j.khatib,
          imam: j.imam,
          muadzin: j.muadzin,
          bilal: j.bilal || '',
          theme: j.theme,
          summary: j.summary || '',
          hallInfo: j.hallInfo || '',
          isFeatured: j.isFeatured,
          authorId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      DEFAULT_AUDIO_TRACKS.forEach((t) => {
        batch.set(doc(db, 'audio_tracks', t.id), {
          title: t.title,
          artist: t.artist,
          category: t.category,
          duration: t.duration,
          audioUrl: t.audioUrl,
          description: t.description || '',
          orderIndex: t.orderIndex,
          authorId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      DEFAULT_FINANCE_TRANSACTIONS.forEach((tx) => {
        batch.set(doc(db, 'finance_transactions', tx.id), {
          date: tx.date,
          type: tx.type,
          category: tx.category,
          title: tx.title,
          amount: tx.amount,
          sourceLabel: tx.sourceLabel,
          notes: tx.notes || '',
          authorId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      DEFAULT_KAJIAN_STREAMS.forEach((k) => {
        batch.set(doc(db, 'kajian_streams', k.id), {
          title: k.title,
          speaker: k.speaker,
          topic: k.topic,
          scheduledAt: k.scheduledAt,
          quality: k.quality,
          streamUrl: k.streamUrl,
          isLive: k.isLive,
          summary: k.summary || '',
          authorId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      DEFAULT_ANNOUNCEMENTS.forEach((a) => {
        batch.set(doc(db, 'announcements', a.id), {
          title: a.title,
          message: a.message,
          category: a.category,
          authorName: a.authorName,
          authorId: user.uid,
          createdAt: serverTimestamp(),
        });
      });

      await batch.commit();
      onStatusMessage('Data awal Masjid Digital Surabaya berhasil disimpan ke database Firestore.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'batch_seed');
    } finally {
      setBusy(false);
    }
  };

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    const numAmount = Number(txAmount);
    if (!txTitle.trim() || !Number.isFinite(numAmount) || numAmount <= 0) {
      onStatusMessage('Mohon isi uraian dan nominal lebih dari 0.');
      return;
    }
    setBusy(true);
    const id = makeDocId('tx');
    try {
      await setDoc(doc(db, 'finance_transactions', id), {
        date: txDate,
        type: txType,
        category: txCategory.trim().slice(0, 60) || 'Umum',
        title: txTitle.trim().slice(0, 160),
        amount: numAmount,
        sourceLabel: txSource.trim().slice(0, 120) || 'Jamaah',
        notes: txNotes.trim().slice(0, 400),
        authorId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setTxTitle('');
      setTxAmount('');
      setTxNotes('');
      onStatusMessage('Transaksi kas berhasil disimpan dan langsung tampil di laporan publik.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `finance_transactions/${id}`);
    } finally {
      setBusy(false);
    }
  };

  const handleAddJumat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    if (!jmKhatib.trim() || !jmImam.trim() || !jmMuadzin.trim() || !jmTheme.trim()) {
      onStatusMessage('Mohon lengkapi tanggal, tema, khatib, imam, dan muadzin.');
      return;
    }
    setBusy(true);
    const id = makeDocId('jumat');
    try {
      await setDoc(doc(db, 'jumat_schedules', id), {
        date: jmDate,
        prayerTime: jmTime,
        khatib: jmKhatib.trim().slice(0, 120),
        imam: jmImam.trim().slice(0, 120),
        muadzin: jmMuadzin.trim().slice(0, 120),
        bilal: jmBilal.trim().slice(0, 120),
        theme: jmTheme.trim().slice(0, 180),
        summary: jmSummary.trim().slice(0, 600),
        hallInfo: jmHallInfo.trim().slice(0, 200),
        isFeatured: jmFeatured,
        authorId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setJmKhatib('');
      setJmImam('');
      setJmMuadzin('');
      setJmBilal('');
      setJmTheme('');
      setJmSummary('');
      onStatusMessage('Jadwal khusus Jumat berhasil ditambahkan.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `jumat_schedules/${id}`);
    } finally {
      setBusy(false);
    }
  };

  const handleAddKajian = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    if (!kjTitle.trim() || !kjSpeaker.trim() || !kjSchedule.trim()) {
      onStatusMessage('Mohon lengkapi judul, pemateri, dan jadwal kajian.');
      return;
    }
    if (kjUrl.trim() && !isValidSafeUrl(kjUrl)) {
      onStatusMessage('Tautan siaran harus diawali https:// atau http://');
      return;
    }
    setBusy(true);
    const id = makeDocId('kajian');
    try {
      await setDoc(doc(db, 'kajian_streams', id), {
        title: kjTitle.trim().slice(0, 160),
        speaker: kjSpeaker.trim().slice(0, 120),
        topic: kjTopic.trim().slice(0, 80) || 'Umum',
        scheduledAt: kjSchedule.trim().slice(0, 60),
        quality: kjQuality,
        streamUrl: kjUrl.trim().slice(0, 500),
        isLive: kjIsLive,
        summary: kjSummary.trim().slice(0, 500),
        authorId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setKjTitle('');
      setKjSpeaker('');
      setKjSchedule('');
      setKjUrl('');
      setKjSummary('');
      setKjIsLive(false);
      onStatusMessage('Jadwal kajian live HD berhasil ditambahkan.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `kajian_streams/${id}`);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleKajianLive = async (stream: KajianStream) => {
    if (!user || !isAdmin) return;
    setBusy(true);
    try {
      await updateDoc(doc(db, 'kajian_streams', stream.id), {
        title: stream.title,
        speaker: stream.speaker,
        topic: stream.topic,
        scheduledAt: stream.scheduledAt,
        quality: stream.quality,
        streamUrl: stream.streamUrl,
        isLive: !stream.isLive,
        summary: stream.summary || '',
        authorId: stream.authorId,
        createdAt: stream.createdAt,
        updatedAt: serverTimestamp(),
      });
      onStatusMessage(
        !stream.isLive
          ? `Status "${stream.title}" diubah menjadi LIVE.`
          : `Status "${stream.title}" diubah menjadi Terjadwal.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `kajian_streams/${stream.id}`);
    } finally {
      setBusy(false);
    }
  };

  const handleAddAudio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    if (!auTitle.trim() || !auArtist.trim()) {
      onStatusMessage('Mohon isi judul dan nama qari/artis.');
      return;
    }
    if (auUrl.trim() && !isValidSafeUrl(auUrl)) {
      onStatusMessage('URL audio MP3 harus diawali https:// atau http://');
      return;
    }
    setBusy(true);
    const id = makeDocId('track');
    try {
      await setDoc(doc(db, 'audio_tracks', id), {
        title: auTitle.trim().slice(0, 120),
        artist: auArtist.trim().slice(0, 120),
        category: auCategory,
        duration: auDuration.trim().slice(0, 10) || '04:00',
        audioUrl: auUrl.trim().slice(0, 500),
        description: auDesc.trim().slice(0, 300),
        orderIndex: audioTracks.length + 1,
        authorId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setAuTitle('');
      setAuArtist('');
      setAuUrl('');
      setAuDesc('');
      onStatusMessage('Audio MP3 baru berhasil ditambahkan ke perpustakaan.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `audio_tracks/${id}`);
    } finally {
      setBusy(false);
    }
  };

  const handleSendAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    if (anTitle.trim().length < 3 || anMessage.trim().length < 5) {
      onStatusMessage('Judul minimal 3 karakter dan isi pesan minimal 5 karakter.');
      return;
    }
    setBusy(true);
    const id = makeDocId('ann');
    try {
      await setDoc(doc(db, 'announcements', id), {
        title: anTitle.trim().slice(0, 140),
        message: anMessage.trim().slice(0, 500),
        category: anCategory,
        authorName: anAuthor.trim().slice(0, 80) || 'Takmir Masjid',
        authorId: user.uid,
        createdAt: serverTimestamp(),
      });
      setAnTitle('');
      setAnMessage('');
      onStatusMessage('Notifikasi push berhasil dikirim secara real-time ke seluruh jamaah.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `announcements/${id}`);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    setBusy(true);
    try {
      await setDoc(doc(db, 'settings', 'masjid'), {
        name: stForm.name.trim().slice(0, 120),
        address: stForm.address.trim().slice(0, 240),
        district: stForm.district.trim().slice(0, 80),
        city: stForm.city.trim().slice(0, 80),
        bankName: stForm.bankName.trim().slice(0, 80),
        bankAccountNumber: stForm.bankAccountNumber.trim().slice(0, 40),
        bankAccountHolder: stForm.bankAccountHolder.trim().slice(0, 120),
        secondaryBankName: (stForm.secondaryBankName || '').trim().slice(0, 80),
        secondaryBankAccountNumber: (stForm.secondaryBankAccountNumber || '').trim().slice(0, 40),
        offsetSubuh: Math.max(-15, Math.min(15, Number(stForm.offsetSubuh) || 0)),
        offsetDzuhur: Math.max(-15, Math.min(15, Number(stForm.offsetDzuhur) || 0)),
        offsetAshar: Math.max(-15, Math.min(15, Number(stForm.offsetAshar) || 0)),
        offsetMaghrib: Math.max(-15, Math.min(15, Number(stForm.offsetMaghrib) || 0)),
        offsetIsya: Math.max(-15, Math.min(15, Number(stForm.offsetIsya) || 0)),
        welcomeNote: (stForm.welcomeNote || '').trim().slice(0, 360),
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      onStatusMessage('Pengaturan masjid dan kalibrasi adzan berhasil disimpan.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/masjid');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (collectionName: string, id: string, label: string) => {
    if (!user || !isAdmin) return;
    if (id.startsWith('tx-') || id.startsWith('jumat-') || id.startsWith('track-') || id.startsWith('kajian-') || id.startsWith('ann-')) {
      if (!hasFirestoreData) {
        onStatusMessage('Data contoh bawaan belum tersimpan di Firestore. Klik "Isi Data Awal" terlebih dahulu.');
        return;
      }
    }
    setBusy(true);
    try {
      await deleteDoc(doc(db, collectionName, id));
      onStatusMessage(`${label} berhasil dihapus.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `${collectionName}/${id}`);
    } finally {
      setBusy(false);
    }
  };

  // --- Auth Gate ---
  if (authLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-sm text-[#5C625C]">
        Memeriksa sesi autentikasi admin...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 sm:py-24">
        <div className="bg-white border border-[#E5E2D9] rounded-xl p-8 sm:p-10 text-center space-y-6">
          <div className="w-12 h-12 rounded-xl bg-[#145338]/10 text-[#145338] flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#181A18]">
              Panel Kontrol Admin
            </h1>
            <p className="text-sm text-[#5C625C] leading-relaxed">
              Akses pengelolaan kas infaq, jadwal Jumat, audio MP3, siaran kajian HD, dan push
              notifikasi dikunci khusus untuk akun administrator resmi yang telah terdaftar.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoogleSignIn}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#145338] rounded-lg hover:bg-[#0F402B] transition-colors cursor-pointer"
          >
            Masuk dengan Akun Google Admin
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 sm:py-24">
        <div className="bg-white border border-[#E5E2D9] rounded-xl p-8 sm:p-10 text-center space-y-5">
          <h1 className="font-serif text-2xl font-semibold text-[#181A18]">
            Akses Khusus Administrator
          </h1>
          <p className="text-sm text-[#5C625C] leading-relaxed">
            Akun ini tidak memiliki izin akses untuk mengubah data masjid. Silakan masuk
            menggunakan akun administrator resmi yang terdaftar.
          </p>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#181A18] bg-[#F8F7F3] border border-[#E5E2D9] rounded-lg hover:bg-[#EFECE4] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Ganti Akun Google</span>
          </button>
        </div>
      </div>
    );
  }

  const tabs: { id: AdminSubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Ringkasan', icon: Database },
    { id: 'finance', label: 'Kas & Infaq', icon: Wallet },
    { id: 'jumat', label: 'Jadwal Jumat', icon: Calendar },
    { id: 'kajian', label: 'Kajian HD', icon: Radio },
    { id: 'audio', label: 'Audio MP3', icon: Headphones },
    { id: 'notify', label: 'Push Jamaah', icon: BellRing },
    { id: 'settings', label: 'Pengaturan', icon: Settings },
  ];

  const totalBalance = transactions.reduce(
    (acc, t) => (t.type === 'income' ? acc + t.amount : acc - t.amount),
    0
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 pb-20">
      {/* Top Admin Header */}
      <div className="bg-white border border-[#E5E2D9] rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#145338] mb-1">
            Panel Admin Terverifikasi
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#181A18]">
            Kontrol Pengurus Masjid
          </h1>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-[#181A18] bg-[#F8F7F3] border border-[#E5E2D9] rounded-lg hover:bg-[#EFECE4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar</span>
        </button>
      </div>

      {/* Sub Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setSubTab(t.id);
                if (t.id === 'settings') setStForm(settings);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#145338] text-white border-[#145338]'
                  : 'bg-white text-[#5C625C] border-[#E5E2D9] hover:text-[#181A18]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Sub-panel Content */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#E5E2D9] rounded-xl p-5">
              <p className="text-xs text-[#5C625C]">Saldo Kas Aktif</p>
              <p className="font-mono text-xl font-semibold text-[#145338] mt-1 tabular-nums">
                {formatRupiah(totalBalance)}
              </p>
            </div>
            <div className="bg-white border border-[#E5E2D9] rounded-xl p-5">
              <p className="text-xs text-[#5C625C]">Jadwal Jumat Terdaftar</p>
              <p className="font-mono text-xl font-semibold text-[#181A18] mt-1 tabular-nums">
                {jumatSchedules.length} pekan
              </p>
            </div>
            <div className="bg-white border border-[#E5E2D9] rounded-xl p-5">
              <p className="text-xs text-[#5C625C]">Koleksi Audio MP3</p>
              <p className="font-mono text-xl font-semibold text-[#181A18] mt-1 tabular-nums">
                {audioTracks.length} track
              </p>
            </div>
            <div className="bg-white border border-[#E5E2D9] rounded-xl p-5">
              <p className="text-xs text-[#5C625C]">Pengumuman Jamaah</p>
              <p className="font-mono text-xl font-semibold text-[#181A18] mt-1 tabular-nums">
                {announcements.length} pesan
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#E5E2D9] rounded-xl p-6 space-y-4">
            <h2 className="font-serif text-xl font-semibold text-[#181A18]">
              Sinkronisasi Database Cloud (Firestore)
            </h2>
            <p className="text-sm text-[#5C625C] leading-relaxed max-w-2xl">
              {hasFirestoreData
                ? 'Database Firestore sudah berisi data masjid aktif. Seluruh perubahan di Panel Admin langsung diperbarui secara real-time untuk jamaah.'
                : 'Database Firestore masih kosong dan saat ini menampilkan data awal bawaan. Klik tombol di bawah untuk menyimpan data contoh Kota Surabaya ke Firestore agar bisa diedit dan dihapus secara permanen.'}
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={handleSeedInitialData}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#145338] rounded-lg hover:bg-[#0F402B] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Database className="w-4 h-4" />
              <span>{hasFirestoreData ? 'Reset & Sinkronkan Data Contoh' : 'Isi Data Awal ke Database'}</span>
            </button>
          </div>
        </div>
      )}

      {subTab === 'finance' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleAddTransaction}
            className="lg:col-span-5 bg-white border border-[#E5E2D9] rounded-xl p-6 space-y-4"
          >
            <h2 className="font-serif text-xl font-semibold text-[#181A18]">
              Catat Transaksi Kas / Infaq
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5C625C] mb-1">Tanggal</label>
                <input
                  type="date"
                  value={txDate}
                  onChange={(e) => setTxDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C625C] mb-1">Jenis</label>
                <select
                  value={txType}
                  onChange={(e) => setTxType(e.target.value as TransactionType)}
                  className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg bg-white"
                >
                  <option value="income">Pemasukan</option>
                  <option value="expense">Pengeluaran</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Uraian Transaksi</label>
              <input
                type="text"
                value={txTitle}
                onChange={(e) => setTxTitle(e.target.value)}
                placeholder="Contoh: Kotak Amal Jumat Pekan Ke-1"
                required
                maxLength={160}
                className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5C625C] mb-1">Nominal (Rp)</label>
                <input
                  type="number"
                  min={1}
                  value={txAmount}
                  onChange={(e) => setTxAmount(e.target.value)}
                  placeholder="2500000"
                  required
                  className="w-full px-3 py-2 text-sm font-mono border border-[#E5E2D9] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C625C] mb-1">Kategori</label>
                <input
                  type="text"
                  value={txCategory}
                  onChange={(e) => setTxCategory(e.target.value)}
                  placeholder="Infaq Jumat / Operasional"
                  required
                  maxLength={60}
                  className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C625C] mb-1">
                Sumber / Tujuan (Publik, tanpa data sensitif)
              </label>
              <input
                type="text"
                value={txSource}
                onChange={(e) => setTxSource(e.target.value)}
                maxLength={120}
                className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Catatan (Opsional)</label>
              <textarea
                value={txNotes}
                onChange={(e) => setTxNotes(e.target.value)}
                rows={2}
                maxLength={400}
                className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#145338] rounded-lg hover:bg-[#0F402B] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Simpan Transaksi Kas</span>
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#E5E2D9] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5E2D9] bg-[#F8F7F3]">
              <h3 className="text-sm font-semibold text-[#181A18]">Daftar Transaksi ({transactions.length})</h3>
            </div>
            <div className="divide-y divide-[#E5E2D9] max-h-[540px] overflow-y-auto">
              {[...transactions]
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((tx) => (
                  <div key={tx.id} className="p-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs font-mono text-[#5C625C]">{tx.date} · {tx.category}</p>
                      <p className="text-sm font-semibold text-[#181A18] truncate">{tx.title}</p>
                      <p
                        className={`text-xs font-mono font-medium tabular-nums ${
                          tx.type === 'income' ? 'text-[#145338]' : 'text-[#9A3412]'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'} {formatRupiah(tx.amount)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDelete('finance_transactions', tx.id, tx.title)}
                      className="p-2 text-[#5C625C] hover:text-[#9A3412] rounded-lg hover:bg-[#F8F7F3] shrink-0 cursor-pointer"
                      aria-label={`Hapus ${tx.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'jumat' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleAddJumat}
            className="lg:col-span-5 bg-white border border-[#E5E2D9] rounded-xl p-6 space-y-4"
          >
            <h2 className="font-serif text-xl font-semibold text-[#181A18]">
              Tambah Jadwal Khusus Jumat
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5C625C] mb-1">Tanggal Jumat</label>
                <input type="date" value={jmDate} onChange={(e) => setJmDate(e.target.value)} required className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C625C] mb-1">Waktu (WIB)</label>
                <input type="time" value={jmTime} onChange={(e) => setJmTime(e.target.value)} required className="w-full px-3 py-2 text-sm font-mono border border-[#E5E2D9] rounded-lg" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Tema Khutbah</label>
              <input type="text" value={jmTheme} onChange={(e) => setJmTheme(e.target.value)} required maxLength={180} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5C625C] mb-1">Khatib</label>
                <input type="text" value={jmKhatib} onChange={(e) => setJmKhatib(e.target.value)} required maxLength={120} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C625C] mb-1">Imam</label>
                <input type="text" value={jmImam} onChange={(e) => setJmImam(e.target.value)} required maxLength={120} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5C625C] mb-1">Muadzin</label>
                <input type="text" value={jmMuadzin} onChange={(e) => setJmMuadzin(e.target.value)} required maxLength={120} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C625C] mb-1">Bilal (Opsional)</label>
                <input type="text" value={jmBilal} onChange={(e) => setJmBilal(e.target.value)} maxLength={120} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Info Area / Kapasitas</label>
              <input type="text" value={jmHallInfo} onChange={(e) => setJmHallInfo(e.target.value)} maxLength={200} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Ringkasan Khutbah</label>
              <textarea value={jmSummary} onChange={(e) => setJmSummary(e.target.value)} rows={2} maxLength={600} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
            </div>
            <label className="flex items-center gap-2 text-sm text-[#181A18]">
              <input type="checkbox" checked={jmFeatured} onChange={(e) => setJmFeatured(e.target.checked)} className="accent-[#145338]" />
              <span>Tampilkan sebagai Jumat Terdekat Utama</span>
            </label>
            <button type="submit" disabled={busy} className="w-full py-2.5 text-sm font-medium text-white bg-[#145338] rounded-lg hover:bg-[#0F402B] disabled:opacity-50 cursor-pointer">
              Simpan Jadwal Jumat
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#E5E2D9] rounded-xl divide-y divide-[#E5E2D9]">
            {[...jumatSchedules].sort((a, b) => a.date.localeCompare(b.date)).map((jm) => (
              <div key={jm.id} className="p-5 flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#145338]">{jm.date} · {jm.prayerTime} WIB</p>
                  <p className="text-sm font-semibold text-[#181A18] mt-0.5">{jm.theme}</p>
                  <p className="text-xs text-[#5C625C] mt-1">Khatib: {jm.khatib} · Imam: {jm.imam}</p>
                </div>
                <button type="button" disabled={busy} onClick={() => handleDelete('jumat_schedules', jm.id, jm.theme)} className="p-2 text-[#5C625C] hover:text-[#9A3412] rounded-lg cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'kajian' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form onSubmit={handleAddKajian} className="lg:col-span-5 bg-white border border-[#E5E2D9] rounded-xl p-6 space-y-4">
            <h2 className="font-serif text-xl font-semibold text-[#181A18]">
              Tambah Siaran Kajian HD
            </h2>
            <div>
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Judul Kajian</label>
              <input type="text" value={kjTitle} onChange={(e) => setKjTitle(e.target.value)} required maxLength={160} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5C625C] mb-1">Pemateri / Ustadz</label>
                <input type="text" value={kjSpeaker} onChange={(e) => setKjSpeaker(e.target.value)} required maxLength={120} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C625C] mb-1">Topik</label>
                <input type="text" value={kjTopic} onChange={(e) => setKjTopic(e.target.value)} required maxLength={80} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5C625C] mb-1">Jadwal Tayang</label>
                <input type="text" value={kjSchedule} onChange={(e) => setKjSchedule(e.target.value)} placeholder="Ahad · 05:30 WIB" required maxLength={60} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C625C] mb-1">Kualitas Siaran</label>
                <select value={kjQuality} onChange={(e) => setKjQuality(e.target.value as StreamQuality)} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg bg-white">
                  <option value="1080p HD">1080p HD</option>
                  <option value="720p HD">720p HD</option>
                  <option value="Audio Only">Audio Only</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Link YouTube Live / Video HD (Opsional)</label>
              <input type="url" value={kjUrl} onChange={(e) => setKjUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." maxLength={500} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Ringkasan</label>
              <textarea value={kjSummary} onChange={(e) => setKjSummary(e.target.value)} rows={2} maxLength={500} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
            </div>
            <label className="flex items-center gap-2 text-sm text-[#181A18]">
              <input type="checkbox" checked={kjIsLive} onChange={(e) => setKjIsLive(e.target.checked)} className="accent-[#145338]" />
              <span>Tandai Sedang LIVE Sekarang</span>
            </label>
            <button type="submit" disabled={busy} className="w-full py-2.5 text-sm font-medium text-white bg-[#145338] rounded-lg hover:bg-[#0F402B] disabled:opacity-50 cursor-pointer">
              Simpan Kajian HD
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#E5E2D9] rounded-xl divide-y divide-[#E5E2D9]">
            {kajianStreams.map((st) => (
              <div key={st.id} className="p-5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#145338]">{st.isLive ? 'LIVE' : 'Terjadwal'} · {st.quality}</p>
                  <p className="text-sm font-semibold text-[#181A18] truncate">{st.title}</p>
                  <p className="text-xs text-[#5C625C]">{st.speaker} · {st.scheduledAt}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleToggleKajianLive(st)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                      st.isLive
                        ? 'bg-[#9A3412] text-white border-[#9A3412]'
                        : 'bg-[#F8F7F3] text-[#181A18] border-[#E5E2D9]'
                    }`}
                  >
                    {st.isLive ? 'Hentikan Live' : 'Set LIVE'}
                  </button>
                  <button type="button" disabled={busy} onClick={() => handleDelete('kajian_streams', st.id, st.title)} className="p-2 text-[#5C625C] hover:text-[#9A3412] rounded-lg cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'audio' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form onSubmit={handleAddAudio} className="lg:col-span-5 bg-white border border-[#E5E2D9] rounded-xl p-6 space-y-4">
            <h2 className="font-serif text-xl font-semibold text-[#181A18]">
              Tambah Audio Sholawat / MP3
            </h2>
            <div>
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Judul Audio</label>
              <input type="text" value={auTitle} onChange={(e) => setAuTitle(e.target.value)} required maxLength={120} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Qari / Grup Sholawat</label>
              <input type="text" value={auArtist} onChange={(e) => setAuArtist(e.target.value)} required maxLength={120} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5C625C] mb-1">Kategori</label>
                <select value={auCategory} onChange={(e) => setAuCategory(e.target.value as AudioCategory)} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg bg-white">
                  <option value="sholawat">Sholawat</option>
                  <option value="murottal">Murottal</option>
                  <option value="adzan">Adzan</option>
                  <option value="doa">Doa & Wirid</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C625C] mb-1">Durasi</label>
                <input type="text" value={auDuration} onChange={(e) => setAuDuration(e.target.value)} placeholder="05:12" required maxLength={10} className="w-full px-3 py-2 text-sm font-mono border border-[#E5E2D9] rounded-lg" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Tautan Langsung MP3 (https://...)</label>
              <input type="url" value={auUrl} onChange={(e) => setAuUrl(e.target.value)} placeholder="https://example.com/sholawat.mp3" maxLength={500} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Keterangan (Opsional)</label>
              <textarea value={auDesc} onChange={(e) => setAuDesc(e.target.value)} rows={2} maxLength={300} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
            </div>
            <button type="submit" disabled={busy} className="w-full py-2.5 text-sm font-medium text-white bg-[#145338] rounded-lg hover:bg-[#0F402B] disabled:opacity-50 cursor-pointer">
              Simpan Audio MP3
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#E5E2D9] rounded-xl divide-y divide-[#E5E2D9]">
            {audioTracks.map((tr) => (
              <div key={tr.id} className="p-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-[#145338] font-medium">{tr.category} · {tr.duration}</p>
                  <p className="text-sm font-semibold text-[#181A18] truncate">{tr.title}</p>
                  <p className="text-xs text-[#5C625C] truncate">{tr.artist}</p>
                </div>
                <button type="button" disabled={busy} onClick={() => handleDelete('audio_tracks', tr.id, tr.title)} className="p-2 text-[#5C625C] hover:text-[#9A3412] rounded-lg cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'notify' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form onSubmit={handleSendAnnouncement} className="lg:col-span-5 bg-white border border-[#E5E2D9] rounded-xl p-6 space-y-4">
            <h2 className="font-serif text-xl font-semibold text-[#181A18]">
              Kirim Notifikasi Push ke Jamaah
            </h2>
            <div>
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Kategori</label>
              <select value={anCategory} onChange={(e) => setAnCategory(e.target.value as AnnouncementCategory)} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg bg-white">
                <option value="penting">Penting</option>
                <option value="jumat">Khusus Jumat</option>
                <option value="kajian">Kajian Live</option>
                <option value="infaq">Laporan Infaq</option>
                <option value="umum">Umum</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Judul Pengumuman</label>
              <input type="text" value={anTitle} onChange={(e) => setAnTitle(e.target.value)} required maxLength={140} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Isi Pesan</label>
              <textarea value={anMessage} onChange={(e) => setAnMessage(e.target.value)} rows={4} required maxLength={500} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Pengirim</label>
              <input type="text" value={anAuthor} onChange={(e) => setAnAuthor(e.target.value)} required maxLength={80} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
            </div>
            <button type="submit" disabled={busy} className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-medium text-white bg-[#145338] rounded-lg hover:bg-[#0F402B] disabled:opacity-50 cursor-pointer">
              <BellRing className="w-4 h-4" />
              <span>Kirim Notifikasi Real-Time</span>
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#E5E2D9] rounded-xl divide-y divide-[#E5E2D9]">
            {announcements.map((an) => (
              <div key={an.id} className="p-4 flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#145338]">{an.category} · {an.authorName}</p>
                  <p className="text-sm font-semibold text-[#181A18] mt-0.5">{an.title}</p>
                  <p className="text-xs text-[#5C625C] mt-1">{an.message}</p>
                </div>
                <button type="button" disabled={busy} onClick={() => handleDelete('announcements', an.id, an.title)} className="p-2 text-[#5C625C] hover:text-[#9A3412] rounded-lg cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="max-w-3xl bg-white border border-[#E5E2D9] rounded-xl p-6 sm:p-8 space-y-5">
          <h2 className="font-serif text-xl font-semibold text-[#181A18]">
            Identitas Masjid, Rekening & Kalibrasi Adzan
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Nama Masjid</label>
              <input type="text" value={stForm.name} onChange={(e) => setStForm({ ...stForm, name: e.target.value })} required maxLength={120} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Alamat Lengkap</label>
              <input type="text" value={stForm.address} onChange={(e) => setStForm({ ...stForm, address: e.target.value })} required maxLength={240} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Kecamatan</label>
              <input type="text" value={stForm.district} onChange={(e) => setStForm({ ...stForm, district: e.target.value })} required maxLength={80} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Kota</label>
              <input type="text" value={stForm.city} onChange={(e) => setStForm({ ...stForm, city: e.target.value })} required maxLength={80} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Bank Utama</label>
              <input type="text" value={stForm.bankName} onChange={(e) => setStForm({ ...stForm, bankName: e.target.value })} required maxLength={80} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Nomor Rekening Utama</label>
              <input type="text" value={stForm.bankAccountNumber} onChange={(e) => setStForm({ ...stForm, bankAccountNumber: e.target.value })} required maxLength={40} className="w-full px-3 py-2 text-sm font-mono border border-[#E5E2D9] rounded-lg" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Atas Nama Rekening</label>
              <input type="text" value={stForm.bankAccountHolder} onChange={(e) => setStForm({ ...stForm, bankAccountHolder: e.target.value })} required maxLength={120} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#5C625C] mb-1">Sambutan Beranda</label>
              <textarea value={stForm.welcomeNote || ''} onChange={(e) => setStForm({ ...stForm, welcomeNote: e.target.value })} rows={2} maxLength={360} className="w-full px-3 py-2 text-sm border border-[#E5E2D9] rounded-lg" />
            </div>
          </div>

          <div className="pt-4 border-t border-[#E5E2D9]">
            <p className="text-xs font-medium text-[#5C625C] mb-3">
              Koreksi Menit Jadwal Sholat Surabaya (-15 s/d +15 menit)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {(
                [
                  ['offsetSubuh', 'Subuh'],
                  ['offsetDzuhur', 'Dzuhur'],
                  ['offsetAshar', 'Ashar'],
                  ['offsetMaghrib', 'Maghrib'],
                  ['offsetIsya', 'Isya'],
                ] as const
              ).map(([field, label]) => (
                <div key={field}>
                  <label className="block text-xs text-[#5C625C] mb-1">{label}</label>
                  <input
                    type="number"
                    min={-15}
                    max={15}
                    value={stForm[field]}
                    onChange={(e) => setStForm({ ...stForm, [field]: Number(e.target.value) })}
                    className="w-full px-2.5 py-2 text-sm font-mono border border-[#E5E2D9] rounded-lg"
                  />
                </div>
              ))}
            </div>
          </div>

          <button type="submit" disabled={busy} className="px-6 py-2.5 text-sm font-medium text-white bg-[#145338] rounded-lg hover:bg-[#0F402B] disabled:opacity-50 cursor-pointer">
            Simpan Pengaturan
          </button>
        </form>
      )}
    </div>
  );
}
