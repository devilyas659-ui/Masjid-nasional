import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { AdminView } from './components/AdminView';
import { AudioView } from './components/AudioView';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { InfaqView } from './components/InfaqView';
import { JumatView } from './components/JumatView';
import { KajianView } from './components/KajianView';
import { MiniPlayer } from './components/MiniPlayer';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RunningTextBar } from './components/RunningTextBar';
import { AmbientMaqamPlayer, playAdzanReminderChime } from './lib/audioEngine';
import {
  DEFAULT_ANNOUNCEMENTS,
  DEFAULT_AUDIO_TRACKS,
  DEFAULT_FINANCE_TRANSACTIONS,
  DEFAULT_JUMAT_SCHEDULES,
  DEFAULT_KAJIAN_STREAMS,
  DEFAULT_SETTINGS,
} from './lib/defaultData';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from './lib/firebase';
import {
  calculateSurabayaPrayerTimes,
  getNextPrayer,
  getSurabayaNow,
} from './lib/prayerTimes';
import {
  ADMIN_EMAIL,
  type ActiveTab,
  type Announcement,
  type AudioTrack,
  type FinanceTransaction,
  type JumatSchedule,
  type KajianStream,
  type MasjidSettings,
} from './types/mosque';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('beranda');
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Live Surabaya Data (falls back smoothly to default seed preview until admin populates Firestore)
  const [settings, setSettings] = useState<MasjidSettings>(DEFAULT_SETTINGS);
  const [jumatSchedules, setJumatSchedules] = useState<JumatSchedule[]>(DEFAULT_JUMAT_SCHEDULES);
  const [audioTracks, setAudioTracks] = useState<AudioTrack[]>(DEFAULT_AUDIO_TRACKS);
  const [transactions, setTransactions] = useState<FinanceTransaction[]>(DEFAULT_FINANCE_TRANSACTIONS);
  const [kajianStreams, setKajianStreams] = useState<KajianStream[]>(DEFAULT_KAJIAN_STREAMS);
  const [announcements, setAnnouncements] = useState<Announcement[]>(DEFAULT_ANNOUNCEMENTS);
  const [hasFirestoreData, setHasFirestoreData] = useState(false);

  // Clock & Auto-Adzan Reminder
  const [clock, setClock] = useState(() => getSurabayaNow());
  const [adzanAutoEnabled, setAdzanAutoEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('masjid_adzan_auto') === 'true';
    } catch {
      return false;
    }
  });
  const [isTestAdzanAlert, setIsTestAdzanAlert] = useState(false);
  const testAdzanTimerRef = useRef<number | null>(null);
  const lastTriggeredPrayerRef = useRef<string>('');

  // Push notifications & Drawer
  const [pushPermission, setPushPermission] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const initialAnnouncementsLoadedRef = useRef(false);
  const knownAnnouncementIdsRef = useRef<Set<string>>(new Set());

  // Toast status feedback
  const [toast, setToast] = useState<string | null>(null);
  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Global Audio Engine (hybrid HTML5 MP3 + soothing maqam preview fallback)
  const htmlAudioRef = useRef<HTMLAudioElement | null>(null);
  const ambientRef = useRef<AmbientMaqamPlayer | null>(null);
  const ambientTickRef = useRef<number | null>(null);
  const [currentTrack, setCurrentTrack] = useState<AudioTrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isAmbientMode, setIsAmbientMode] = useState(false);
  const [audioTime, setAudioTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [volume, setVolume] = useState(0.75);
  const [isLooping, setIsLooping] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [hideMiniPlayer, setHideMiniPlayer] = useState(false);

  const isAdmin = Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  // Startup Firestore connectivity check & Auth subscription
  useEffect(() => {
    testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return unsub;
  }, []);

  // Load mosque collections from Firestore (quota-efficient one-time reads + scoped queries)
  const loadFirestoreCollections = useCallback(async () => {
    try {
      const settingsSnap = await getDoc(doc(db, 'settings', 'masjid'));
      let foundAny = false;
      if (settingsSnap.exists()) {
        setSettings(settingsSnap.data() as MasjidSettings);
        foundAny = true;
      }

      const [jmSnap, trSnap, txSnap] = await Promise.all([
        getDocs(query(collection(db, 'jumat_schedules'), where('isFeatured', 'in', [true, false]), limit(30))),
        getDocs(query(collection(db, 'audio_tracks'), where('category', 'in', ['sholawat', 'murottal', 'adzan', 'doa']), limit(50))),
        getDocs(query(collection(db, 'finance_transactions'), where('type', 'in', ['income', 'expense']), limit(100))),
      ]);

      if (!jmSnap.empty) {
        setJumatSchedules(jmSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<JumatSchedule, 'id'>) })));
        foundAny = true;
      }
      if (!trSnap.empty) {
        setAudioTracks(trSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AudioTrack, 'id'>) })));
        foundAny = true;
      }
      if (!txSnap.empty) {
        setTransactions(txSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FinanceTransaction, 'id'>) })));
        foundAny = true;
      }
      setHasFirestoreData(foundAny);
    } catch (error) {
      console.warn('Membaca data Firestore gagal, menggunakan data pratinjau:', error);
    }
  }, []);

  useEffect(() => {
    loadFirestoreCollections();
  }, [loadFirestoreCollections]);

  // Real-time listener for Kajian Live HD status
  useEffect(() => {
    const q = query(
      collection(db, 'kajian_streams'),
      where('quality', 'in', ['1080p HD', '720p HD', 'Audio Only']),
      limit(30)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (!snap.empty) {
          setKajianStreams(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<KajianStream, 'id'>) })));
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'kajian_streams');
      }
    );
    return unsub;
  }, []);

  // Real-time listener for Announcements / Push Notifications
  useEffect(() => {
    const q = query(
      collection(db, 'announcements'),
      where('category', 'in', ['penting', 'jumat', 'kajian', 'infaq', 'umum']),
      limit(30)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (!snap.empty) {
          const items = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<Announcement, 'id'>) }))
            .sort((a, b) => {
              const tA = typeof a.createdAt === 'object' && a.createdAt && 'seconds' in a.createdAt ? Number(a.createdAt.seconds) : Date.parse(String(a.createdAt || '')) / 1000 || 0;
              const tB = typeof b.createdAt === 'object' && b.createdAt && 'seconds' in b.createdAt ? Number(b.createdAt.seconds) : Date.parse(String(b.createdAt || '')) / 1000 || 0;
              return tB - tA;
            });

          // Detect newly arriving announcements after initial load for live push alert
          if (initialAnnouncementsLoadedRef.current) {
            const newlyAdded = items.filter((item) => !knownAnnouncementIdsRef.current.has(item.id));
            if (newlyAdded.length > 0) {
              const latest = newlyAdded[0];
              setUnreadCount((c) => c + newlyAdded.length);
              showToast(`Pengumuman baru: ${latest.title}`);
              if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
                try {
                  new Notification(`Masjid Digital Surabaya — ${latest.title}`, {
                    body: latest.message,
                  });
                } catch {
                  // Ignore notification runtime restriction in sandbox iframe
                }
              }
            }
          } else {
            initialAnnouncementsLoadedRef.current = true;
          }

          knownAnnouncementIdsRef.current = new Set(items.map((i) => i.id));
          setAnnouncements(items);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'announcements');
      }
    );
    return unsub;
  }, [showToast]);

  // Live Surabaya Clock tick (every 1s)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setClock(getSurabayaNow());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const prayerTimes = useMemo(
    () =>
      calculateSurabayaPrayerTimes(clock.year, clock.month, clock.day, {
        offsetSubuh: settings.offsetSubuh,
        offsetDzuhur: settings.offsetDzuhur,
        offsetAshar: settings.offsetAshar,
        offsetMaghrib: settings.offsetMaghrib,
        offsetIsya: settings.offsetIsya,
      }),
    [clock.year, clock.month, clock.day, settings]
  );

  const { next: nextPrayer, countdownText } = useMemo(
    () => getNextPrayer(prayerTimes, clock.totalMinutes, clock.seconds),
    [prayerTimes, clock.totalMinutes, clock.seconds]
  );

  // Active Adzan visual window: blinks for 3 minutes when entering an obligatory prayer time
  const activeAdzanPrayer = useMemo(() => {
    return (
      prayerTimes.find(
        (t) =>
          t.isObligatory &&
          clock.totalMinutes >= t.minutes &&
          clock.totalMinutes < t.minutes + 3
      ) || null
    );
  }, [prayerTimes, clock.totalMinutes]);

  // Automatic Adzan reminder trigger at exact prayer minute
  useEffect(() => {
    if (!adzanAutoEnabled) return;
    const hit = prayerTimes.find(
      (t) => t.isObligatory && t.minutes === clock.totalMinutes && clock.seconds < 5
    );
    if (hit) {
      const marker = `${clock.isoDate}-${hit.key}`;
      if (lastTriggeredPrayerRef.current !== marker) {
        lastTriggeredPrayerRef.current = marker;
        playAdzanReminderChime();
        showToast(`Waktunya sholat ${hit.label} (${hit.time} WIB) untuk wilayah Kota Surabaya.`);
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification(`Waktu Sholat ${hit.label} — Surabaya`, {
              body: `Telah masuk waktu ${hit.label} (${hit.time} WIB).`,
            });
          } catch {
            // Safe ignore
          }
        }
      }
    }
  }, [adzanAutoEnabled, prayerTimes, clock, showToast]);

  const handleToggleAdzanAuto = () => {
    const next = !adzanAutoEnabled;
    setAdzanAutoEnabled(next);
    try {
      localStorage.setItem('masjid_adzan_auto', String(next));
    } catch {
      // ignore
    }
    showToast(
      next
        ? 'Pengingat Adzan otomatis diaktifkan untuk Kota Surabaya.'
        : 'Pengingat Adzan otomatis dinonaktifkan.'
    );
  };

  const handleDismissTestAdzan = () => {
    setIsTestAdzanAlert(false);
    if (testAdzanTimerRef.current !== null) {
      window.clearTimeout(testAdzanTimerRef.current);
      testAdzanTimerRef.current = null;
    }
  };

  const handleTestAdzanSound = () => {
    playAdzanReminderChime();
    setIsTestAdzanAlert(true);
    if (testAdzanTimerRef.current !== null) {
      window.clearTimeout(testAdzanTimerRef.current);
    }
    testAdzanTimerRef.current = window.setTimeout(() => {
      setIsTestAdzanAlert(false);
      testAdzanTimerRef.current = null;
    }, 12000);
    showToast('Teks jalan berkedip & suara pengingat adzan sedang diuji.');
  };

  useEffect(() => {
    return () => {
      if (testAdzanTimerRef.current !== null) {
        window.clearTimeout(testAdzanTimerRef.current);
      }
    };
  }, []);

  const handleRequestPushPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPushPermission('unsupported');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setPushPermission(perm);
      showToast(
        perm === 'granted'
          ? 'Notifikasi push jamaah berhasil diaktifkan.'
          : 'Izin notifikasi belum diberikan. Pengumuman tetap tampil real-time di dalam aplikasi.'
      );
    } catch {
      showToast('Pengaturan notifikasi browser tidak tersedia di jendela pratinjau ini.');
    }
  };

  // --- Audio Player Controls ---
  const stopAllAudio = useCallback(() => {
    if (htmlAudioRef.current) {
      htmlAudioRef.current.pause();
    }
    ambientRef.current?.stop();
    if (ambientTickRef.current !== null) {
      window.clearInterval(ambientTickRef.current);
      ambientTickRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  const startAmbientPlayback = useCallback(
    (track: AudioTrack, reason?: string) => {
      if (!ambientRef.current) ambientRef.current = new AmbientMaqamPlayer();
      ambientRef.current.start(track.category, volume);
      setIsAmbientMode(true);
      setIsPlaying(true);
      setAudioDuration(240);
      setAudioTime(0);
      setAudioError(reason || null);
      if (ambientTickRef.current !== null) window.clearInterval(ambientTickRef.current);
      ambientTickRef.current = window.setInterval(() => {
        setAudioTime((prev) => (prev >= 240 ? 0 : prev + 1));
      }, 1000);
    },
    [volume]
  );

  const playTrack = useCallback(
    (track: AudioTrack) => {
      stopAllAudio();
      setCurrentTrack(track);
      setHideMiniPlayer(false);
      setAudioError(null);
      setAudioTime(0);

      if (track.audioUrl && track.audioUrl.startsWith('http')) {
        if (!htmlAudioRef.current) {
          htmlAudioRef.current = new Audio();
        }
        const el = htmlAudioRef.current;
        el.src = track.audioUrl;
        el.volume = volume;
        el.loop = isLooping;
        el.ontimeupdate = () => setAudioTime(el.currentTime || 0);
        el.onloadedmetadata = () => setAudioDuration(el.duration || 0);
        el.onended = () => {
          if (!isLooping) setIsPlaying(false);
        };
        setIsAmbientMode(false);
        el.play()
          .then(() => {
            setIsPlaying(true);
          })
          .catch(() => {
            startAmbientPlayback(
              track,
              'Sumber MP3 eksternal tidak dapat diputar di browser ini, beralih ke iringan maqam.'
            );
          });
      } else {
        startAmbientPlayback(track);
      }
    },
    [isLooping, startAmbientPlayback, stopAllAudio, volume]
  );

  const togglePlay = useCallback(() => {
    if (!currentTrack) {
      if (audioTracks[0]) playTrack(audioTracks[0]);
      return;
    }
    if (isPlaying) {
      if (isAmbientMode) {
        ambientRef.current?.stop();
        if (ambientTickRef.current !== null) {
          window.clearInterval(ambientTickRef.current);
          ambientTickRef.current = null;
        }
      } else {
        htmlAudioRef.current?.pause();
      }
      setIsPlaying(false);
    } else {
      if (isAmbientMode) {
        ambientRef.current?.start(currentTrack.category, volume);
        if (ambientTickRef.current !== null) window.clearInterval(ambientTickRef.current);
        ambientTickRef.current = window.setInterval(() => {
          setAudioTime((prev) => (prev >= 240 ? 0 : prev + 1));
        }, 1000);
        setIsPlaying(true);
      } else if (htmlAudioRef.current) {
        htmlAudioRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => startAmbientPlayback(currentTrack));
      }
    }
  }, [audioTracks, currentTrack, isAmbientMode, isPlaying, playTrack, startAmbientPlayback, volume]);

  const handleNextTrack = useCallback(() => {
    if (audioTracks.length === 0) return;
    const idx = currentTrack ? audioTracks.findIndex((t) => t.id === currentTrack.id) : -1;
    const next = audioTracks[(idx + 1) % audioTracks.length];
    playTrack(next);
  }, [audioTracks, currentTrack, playTrack]);

  const handlePrevTrack = useCallback(() => {
    if (audioTracks.length === 0) return;
    const idx = currentTrack ? audioTracks.findIndex((t) => t.id === currentTrack.id) : 0;
    const prev = audioTracks[(idx - 1 + audioTracks.length) % audioTracks.length];
    playTrack(prev);
  }, [audioTracks, currentTrack, playTrack]);

  const handleSeek = (seconds: number) => {
    setAudioTime(seconds);
    if (!isAmbientMode && htmlAudioRef.current && Number.isFinite(seconds)) {
      htmlAudioRef.current.currentTime = seconds;
    }
  };

  const handleVolumeChange = (vol: number) => {
    setVolume(vol);
    if (htmlAudioRef.current) htmlAudioRef.current.volume = vol;
    ambientRef.current?.setVolume(vol);
  };

  const handleToggleLoop = () => {
    const next = !isLooping;
    setIsLooping(next);
    if (htmlAudioRef.current) htmlAudioRef.current.loop = next;
  };

  useEffect(() => {
    return () => {
      stopAllAudio();
    };
  }, [stopAllAudio]);

  // Derived summaries
  const balanceSummary = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of transactions) {
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    }
    return { balance: income - expense, income, expense };
  }, [transactions]);

  const featuredJumat = useMemo(
    () =>
      [...jumatSchedules].sort((a, b) => a.date.localeCompare(b.date)).find((s) => s.isFeatured) ||
      jumatSchedules[0],
    [jumatSchedules]
  );

  const fridayDzuhurTime =
    prayerTimes.find((t) => t.key === 'dzuhur')?.time || '11:42';
  const liveKajian = kajianStreams.find((k) => k.isLive);

  const handleGoogleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Berhasil masuk dengan akun Google.');
    } catch (err) {
      console.error(err);
      showToast('Gagal masuk dengan Google. Pastikan popup diizinkan browser.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    showToast('Anda telah keluar dari akun.');
  };

  const handleAdminStatusMessage = (msg: string) => {
    showToast(msg);
    loadFirestoreCollections();
  };

  const handlePlayAlKahfi = () => {
    const alkahfi =
      audioTracks.find((t) => t.title.toLowerCase().includes('kahfi')) || audioTracks[0];
    if (alkahfi) {
      playTrack(alkahfi);
      setActiveTab('audio');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F3] text-[#181A18]">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isAdmin={isAdmin}
      />

      <RunningTextBar
        settings={settings}
        nextPrayer={nextPrayer}
        countdownText={countdownText}
        featuredJumat={featuredJumat}
        liveKajian={liveKajian}
        latestAnnouncement={announcements[0]}
        balance={balanceSummary.balance}
        activeAdzanPrayer={activeAdzanPrayer}
        isTestAdzanAlert={isTestAdzanAlert}
        onTestAdzanClick={handleTestAdzanSound}
        onDismissTestAdzan={handleDismissTestAdzan}
      />

      <main className="flex-1">
        {activeTab === 'beranda' && (
          <HomeView
            settings={settings}
            prayerTimes={prayerTimes}
            nextPrayer={nextPrayer}
            countdownText={countdownText}
            currentTimeWib={clock.formattedTime}
            currentDateWib={clock.formattedDate}
            adzanAutoEnabled={adzanAutoEnabled}
            onToggleAdzanAuto={handleToggleAdzanAuto}
            onTestAdzanSound={handleTestAdzanSound}
            pushPermission={pushPermission}
            onRequestPushPermission={handleRequestPushPermission}
            announcements={announcements}
            featuredJumat={featuredJumat}
            liveKajian={liveKajian}
            balanceSummary={balanceSummary}
            onSelectTab={setActiveTab}
            onOpenNotifications={() => {
              setUnreadCount(0);
              setDrawerOpen(true);
            }}
            unreadAnnouncementsCount={unreadCount}
            onNotify={showToast}
          />
        )}

        {activeTab === 'jumat' && (
          <JumatView
            settings={settings}
            schedules={jumatSchedules}
            fridayDzuhurTime={fridayDzuhurTime}
            onSelectTab={setActiveTab}
            onPlayAlKahfi={handlePlayAlKahfi}
          />
        )}

        {activeTab === 'audio' && (
          <AudioView
            tracks={audioTracks}
            currentTrack={currentTrack}
            isPlaying={isPlaying}
            isAmbientMode={isAmbientMode}
            currentTime={audioTime}
            duration={audioDuration}
            volume={volume}
            isLooping={isLooping}
            audioError={audioError}
            onSelectTrack={playTrack}
            onTogglePlay={togglePlay}
            onNext={handleNextTrack}
            onPrev={handlePrevTrack}
            onSeek={handleSeek}
            onVolumeChange={handleVolumeChange}
            onToggleLoop={handleToggleLoop}
          />
        )}

        {activeTab === 'infaq' && (
          <InfaqView settings={settings} transactions={transactions} />
        )}

        {activeTab === 'kajian' && (
          <KajianView
            streams={kajianStreams}
            pushPermission={pushPermission}
            onRequestPushPermission={handleRequestPushPermission}
          />
        )}

        {activeTab === 'admin' && (
          <AdminView
            user={user}
            isAdmin={isAdmin}
            authLoading={authLoading}
            hasFirestoreData={hasFirestoreData}
            onGoogleSignIn={handleGoogleSignIn}
            onSignOut={handleSignOut}
            settings={settings}
            jumatSchedules={jumatSchedules}
            audioTracks={audioTracks}
            transactions={transactions}
            kajianStreams={kajianStreams}
            announcements={announcements}
            onStatusMessage={handleAdminStatusMessage}
          />
        )}
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="border-t border-[#E5E2D9] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#5C625C]">
          <div>
            <p className="font-serif text-sm font-semibold text-[#181A18]">{settings.name}</p>
            <p className="mt-1">
              {settings.address}, {settings.district}, {settings.city}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => setActiveTab('jumat')} className="hover:text-[#145338] cursor-pointer">
              Jadwal Jumat
            </button>
            <button type="button" onClick={() => setActiveTab('infaq')} className="hover:text-[#145338] cursor-pointer">
              Laporan Kas
            </button>
            <button type="button" onClick={() => setActiveTab('kajian')} className="hover:text-[#145338] cursor-pointer">
              Kajian HD
            </button>
            <button type="button" onClick={() => setActiveTab('admin')} className="hover:text-[#145338] cursor-pointer">
              Admin
            </button>
            <PWAInstallButton variant="subtle" onCopied={showToast} />
          </div>
        </div>
      </footer>

      {/* Notifications Drawer */}
      <NotificationsDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        announcements={announcements}
        pushPermission={pushPermission}
        onRequestPushPermission={handleRequestPushPermission}
      />

      {/* Persistent Compact Mini-Player (hidden when idle or inside Audio tab) */}
      {currentTrack && activeTab !== 'audio' && !hideMiniPlayer && (
        <MiniPlayer
          track={currentTrack}
          isPlaying={isPlaying}
          onTogglePlay={togglePlay}
          onNext={handleNextTrack}
          onOpenAudioTab={() => setActiveTab('audio')}
          onClose={() => {
            stopAllAudio();
            setHideMiniPlayer(true);
          }}
        />
      )}

      <OfflineIndicator />

      {/* Subtle Transient Toast */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 max-w-md w-[calc(100%-2rem)] bg-[#181A18] text-white text-xs sm:text-sm px-4 py-3 rounded-xl shadow-lg text-center">
          {toast}
        </div>
      )}
    </div>
  );
}
