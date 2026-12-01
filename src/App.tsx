import { isConfigured, supabase, viaProxy } from "./supabase";
import { rooms, type Category, type Room } from "./rooms";
import { FormEvent, ReactNode, useCallback, useEffect, useMemo, useState } from "react";

type Screen = "home" | "detail" | "form" | "bookings" | "notifications" | "profile";
type Booking = {
  id: string;
  mine?: boolean;
  status?: BookingStatus;
  confirmDeadline?: number;
  startTs?: number;
  roomId: string;
  name: string;
  purpose: string;
  date: string;
  start: string;
  end: string;
};

const Icon = ({ name, size = 20 }: { name: string; size?: number }) => {
  const paths: Record<string, ReactNode> = {
    home: <><path d="m3 11 9-8 9 8" /><path d="M5 10v10h14V10M9 20v-6h6v6" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    back: <path d="m15 18-6-6 6-6" />,
    chevron: <path d="m9 18 6-6-6-6" />,
    building: <><path d="M4 21V4h11v17M15 9h5v12M8 8h3M8 12h3M8 16h3M2 21h20" /></>,
    people: <><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2" /><path d="M3 20a6 6 0 0 1 12 0M14 15a5 5 0 0 1 7 5" /></>,
    wifi: <><path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0" /><circle cx="12" cy="19" r="1" fill="currentColor" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M14 3h6a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-6" /></>,
    help: <><circle cx="12" cy="12" r="9" /><path d="M9.8 9a2.3 2.3 0 1 1 3.3 2.1c-.8.4-1.1.9-1.1 1.9M12 17h.01" /></>,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7h.01" /></>,
    filter: <><path d="M4 7h16M7 12h10M10 17h4" /></>,
    empty: <><path d="M5 8h14l1 13H4L5 8Z" /><path d="M9 10V6a3 3 0 0 1 6 0v4" /></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
};

const categoryLabels: Record<Category, string> = {
  "Building A": "Gedung A",
  "Building B": "Gedung B",
};

const timeSlots = Array.from({ length: 14 }, (_, index) => {
  const hour = index + 7;
  return `${String(hour).padStart(2, "0")}:00`;
});

type BookingStatus = "pending" | "confirmed" | "checked_in" | "expired";
const CHECKIN_BEFORE = 60_000;
const CHECKIN_GRACE = 600_000;
const isLive = (b: Booking, now = Date.now()) => b.status === "checked_in" || (b.status === "pending" && now <= (b.confirmDeadline ?? 0)) || (b.status === "confirmed" && now <= (b.startTs ?? 0) + CHECKIN_GRACE);
type ClassRow = { room_id: string; weekday: number; start_min: number; end_min: number; course: string | null };
let classRows: ClassRow[] = [];
const isoDow = (date: string) => { const d = new Date(`${date}T00:00:00`).getDay(); return d === 0 ? 7 : d; };
const classSlotsFor = (room: Room, date: string) => {
  const set = new Set<string>();
  const dow = isoDow(date);
  classRows.filter((c) => c.room_id === room.id && c.weekday === dow).forEach((c) => timeSlots.forEach((t) => { const h = Number(t.slice(0, 2)) * 60; if (c.start_min < h + 60 && c.end_min > h) set.add(t); }));
  return set;
};
const isPastSlot = (date: string, slot: string) => new Date(`${date}T${slot}:00`).getTime() < Date.now();
type BookingRow = { id: string; room_id: string; user_id: string; name: string; purpose: string; booking_date: string; start_hour: number; end_hour: number; status: string; start_ts: string; confirm_deadline: string };
const hh = (n: number) => `${String(n).padStart(2, "0")}:00`;
const rowToBooking = (row: BookingRow, uid: string): Booking => ({ id: row.id, roomId: row.room_id, name: row.name, purpose: row.purpose, date: row.booking_date, start: hh(row.start_hour), end: hh(row.end_hour), mine: row.user_id === uid, status: row.status as BookingStatus, startTs: Date.parse(row.start_ts), confirmDeadline: Date.parse(row.confirm_deadline) });
const toLocalISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const today = toLocalISO(new Date());
const hourEnd = (slot: string) => `${String(Number(slot.slice(0, 2)) + 1).padStart(2, "0")}:00`;
// Ganti dengan nomor resmi layanan peminjaman ruangan kampus.
const CONTACT = { label: "Layanan Peminjaman Ruangan", phone: "(021) 8910 9762", hours: "Hubungi kami untuk perubahan, pembatalan, atau bantuan booking" };
const bookedSlotsFor = (room: Room, date: string, bookings: Booking[]) => {
  const set = classSlotsFor(room, date);
  bookings.filter((b) => b.roomId === room.id && b.date === date && isLive(b)).forEach((b) => timeSlots.filter((t) => t >= b.start && t < b.end).forEach((t) => set.add(t)));
  return set;
};
const greeting = () => { const h = new Date().getHours(); return h < 11 ? "Selamat pagi," : h < 15 ? "Selamat siang," : h < 18 ? "Selamat sore," : "Selamat malam,"; };

function LogoMark({ large }: { large?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <div className={`brand-mark ${large ? "large" : ""}`}><span>PU</span></div>;
  return <img className={`brand-logo ${large ? "large" : ""}`} src="/logo-pu.png" alt="Logo President University" onError={() => setFailed(true)} />;
}

function ContactCard() {
  return (
    <a className="contact-card" href={`tel:${CONTACT.phone.replace(/[^+\d]/g, "")}`}>
      <div className="contact-icon"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" /></svg></div>
      <div><span>{CONTACT.label}</span><strong>{CONTACT.phone}</strong><small>{CONTACT.hours}</small></div>
    </a>
  );
}

function UniversityLogo({ light = false, large = false }: { light?: boolean; large?: boolean }) {
  return (
    <div className={`brand ${light ? "brand-light" : ""} ${large ? "brand-large" : ""}`}>
      <LogoMark large={large} />
      <div className="brand-copy">
        <strong>President University</strong>
        <span>{large ? "Room Booking System" : "Room Booking"}</span>
      </div>
    </div>
  );
}

function BottomNav({ active, navigate }: { active: Screen; navigate: (screen: Screen) => void }) {
  const items: { key: Screen; label: string; icon: string }[] = [
    { key: "home", label: "Home", icon: "home" },
    { key: "bookings", label: "Booking Saya", icon: "calendar" },
    { key: "notifications", label: "Notifikasi", icon: "bell" },
    { key: "profile", label: "Profil", icon: "user" },
  ];
  return (
    <nav className="bottom-nav" aria-label="Navigasi utama">
      {items.map((item) => (
        <button key={item.key} className={active === item.key || (active === "detail" && item.key === "home") ? "nav-item active" : "nav-item"} onClick={() => navigate(item.key)}>
          <Icon name={item.icon} size={21} />
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}

function AppHeader({ title, subtitle, back, onProfile, studentName }: { title?: string; subtitle?: string; back?: () => void; onProfile?: () => void; studentName?: string }) {
  if (title) {
    return (
      <header className="page-header">
        <button className="icon-button" onClick={back} aria-label="Kembali"><Icon name="back" /></button>
        <div className="page-title"><strong>{title}</strong>{subtitle && <span>{subtitle}</span>}</div>
        <div className="header-brand" aria-label="President University"><div className="mini-mark">PU</div><span>President<br />University</span></div>
      </header>
    );
  }
  return (
    <header className="home-header">
      <div className="home-identity">
        <UniversityLogo light />
        {studentName && <span>Halo, <strong>{studentName}</strong></span>}
      </div>
      {onProfile
        ? <button className="header-avatar" onClick={onProfile} aria-label="Buka profil"><Icon name="user" size={18} /></button>
        : <div className="header-avatar" aria-hidden="true"><Icon name="user" size={18} /></div>}
    </header>
  );
}

function StatusBadge({ status }: { status: "available" | "booked" | "maintenance" }) {
  const labels = { available: "Kosong", booked: "Terbooking", maintenance: "Maintenance" };
  return <span className={`status status-${status}`}><i />{labels[status]}</span>;
}

export default function App() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [studentEmail, setStudentEmail] = useState("");
  const [screen, setScreen] = useState<Screen>("home");
  const [category, setCategory] = useState<Category>("Building B");
  const [query, setQuery] = useState("");
  const [selectedRoomId, setSelectedRoomId] = useState("B-100");
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [toast, setToast] = useState("");
  const [date, setDate] = useState(today);
  const [userId, setUserId] = useState("");
  const [ready, setReady] = useState(false);
  const fetchBookings = useCallback(async (uid: string) => {
    await supabase.rpc("expire_bookings");
    const { data, error } = await supabase.from("bookings").select("*").gte("booking_date", today).in("status", ["pending", "confirmed", "checked_in"]);
    if (!error && data) setBookings((data as BookingRow[]).map((row) => rowToBooking(row, uid)).filter((b) => isLive(b)));
  }, []);
  useEffect(() => {
    if (!isConfigured) { setReady(true); return; }
    const apply = (user: { id: string; email?: string } | null | undefined) => { setUserId(user?.id ?? ""); setStudentEmail(user?.email ?? ""); setLoggedIn(Boolean(user)); if (!user) setBookings([]); };
    supabase.auth.getSession().then(({ data }) => { apply(data.session?.user); setReady(true); });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => apply(session?.user));
    return () => sub.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!loggedIn || !userId) return;
    fetchBookings(userId);
    supabase.from("class_schedule").select("room_id,weekday,start_min,end_min,course").then(({ data }) => { if (data) { classRows = data as ClassRow[]; setBookings((list) => [...list]); } });
    const timer = setInterval(() => fetchBookings(userId), 15000);
    const channel = viaProxy ? null : supabase.channel("bookings-live").on("postgres_changes", { event: "*", schema: "public", table: "bookings" }, () => fetchBookings(userId)).subscribe();
    return () => { clearInterval(timer); if (channel) supabase.removeChannel(channel); };
  }, [loggedIn, userId, fetchBookings]);

  const selectedRoom = rooms.find((room) => room.id === selectedRoomId) ?? rooms[0];

  const getStatus = (room: Room): "available" | "booked" | "maintenance" => {
    if (room.maintenance) return "maintenance";
    if (bookedSlotsFor(room, date, bookings).size >= timeSlots.length) return "booked";
    return "available";
  };

  const visibleRooms = useMemo(() => rooms.filter((room) =>
    room.category === category && room.name.toLowerCase().includes(query.toLowerCase())
  ), [category, query]);

  const roomGroups = useMemo(() => {
    return visibleRooms.reduce<Record<string, Room[]>>((groups, room) => {
      (groups[room.floor] ??= []).push(room);
      return groups;
    }, {});
  }, [visibleRooms]);

  const navigate = (next: Screen) => {
    setScreen(next);
    setToast("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openRoom = (room: Room) => {
    setSelectedRoomId(room.id);
    setSelectedSlots([]);
    navigate("detail");
  };

  const addBooking = async (b: Omit<Booking, "id">): Promise<string | null> => {
    const { error } = await supabase.from("bookings").insert({ room_id: b.roomId, name: b.name, purpose: b.purpose, booking_date: b.date, start_hour: Number(b.start.slice(0, 2)), end_hour: Number(b.end.slice(0, 2)) });
    await fetchBookings(userId);
    if (error) return /kuliah/i.test(error.message) ? "Ruangan dipakai jadwal kuliah pada jam tersebut." : /lewat/i.test(error.message) ? "Jam tersebut sudah lewat." : error.code === "23P01" ? "Jam ini baru saja dipesan pengguna lain. Kembali dan pilih jam lain." : "Booking gagal disimpan. Coba lagi.";
    setToast("Booking dibuat. Konfirmasi dalam 10 menit agar tidak dibatalkan otomatis.");
    setScreen("bookings");
    return null;
  };

  const cancelBooking = async () => {
    if (!cancelTarget) return;
    const { error } = await supabase.from("bookings").delete().eq("id", cancelTarget.id);
    setCancelTarget(null);
    await fetchBookings(userId);
    setToast(error ? "Gagal membatalkan booking." : "Booking dibatalkan. Ruangan kembali tersedia.");
  };

  const bookingAction = async (fn: "confirm_booking" | "check_in_booking", b: Booking) => {
    const { error } = await supabase.rpc(fn, { b: b.id });
    await fetchBookings(userId);
    setToast(error ? error.message : fn === "confirm_booking" ? "Booking dikonfirmasi. Lakukan check-in saat waktunya tiba." : "Check-in berhasil. Selamat menggunakan ruangan.");
  };

  const authenticate = async (mode: "login" | "signup", email: string, password: string): Promise<string | null> => {
    const { data, error } = mode === "signup" ? await supabase.auth.signUp({ email, password }) : await supabase.auth.signInWithPassword({ email, password });
    if (error) return error.message.includes("Invalid login") ? "Email atau password salah." : error.message.includes("already") ? "Email sudah terdaftar. Silakan masuk." : error.message.includes("Database error") ? "Gunakan email mahasiswa @student.president.ac.id." : error.message;
    if (mode === "signup" && !data.session) return "Akun dibuat. Cek email untuk konfirmasi, lalu masuk.";
    return null;
  };

  const stats = useMemo(() => {
    const active = rooms.filter((room) => !room.maintenance);
    const used = active.reduce((n, room) => n + bookedSlotsFor(room, date, bookings).size, 0);
    return { total: rooms.length, free: active.filter((room) => bookedSlotsFor(room, date, bookings).size < timeSlots.length).length, mine: bookings.filter((b) => b.mine).length, usage: Math.round((used / (active.length * timeSlots.length)) * 100) };
  }, [date, bookings]);

  const studentName = studentEmail.split("@")[0] || "Mahasiswa";

  if (!isConfigured) return <main className="login-screen"><section className="login-panel"><h1>Konfigurasi belum lengkap</h1><p>Buat file .env berisi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY (lihat SETUP.md), lalu jalankan ulang npm run dev.</p></section></main>;
  if (!ready) return null;
  if (!loggedIn) return <LoginScreen onAuth={authenticate} />;

  return (
    <main className="app-shell">
      <div className="screen-transition" key={screen}>
        {screen === "home" && (
          <HomeScreen
            category={category}
            setCategory={setCategory}
            query={query}
            setQuery={setQuery}
            roomGroups={roomGroups}
            getStatus={getStatus}
            openRoom={openRoom}
            bookingCount={bookings.filter((b) => b.mine).length}
            stats={stats}
            date={date}
            setDate={setDate}
            onBookings={() => navigate("bookings")}
            onProfile={() => navigate("profile")}
            studentName={studentName}
          />
        )}
        {screen === "detail" && (
          <DetailScreen
            room={selectedRoom}
            status={getStatus(selectedRoom)}
            selectedSlots={selectedSlots}
            setSelectedSlots={setSelectedSlots}
            bookings={bookings}
            date={date}
            back={() => navigate("home")}
            book={() => navigate("form")}
          />
        )}
        {screen === "form" && (
          <BookingForm room={selectedRoom} selectedSlots={selectedSlots} bookings={bookings} date={date} defaultName={studentName} onCancel={() => navigate("detail")} onConfirm={addBooking} />
        )}
        {screen === "bookings" && (
          <BookingsScreen bookings={bookings.filter((b) => b.mine)} onCancel={setCancelTarget} onAction={bookingAction} onBrowse={() => navigate("home")} toast={toast} />
        )}
        {screen === "notifications" && <NotificationsScreen />}
        {screen === "profile" && <ProfileScreen studentEmail={studentEmail} studentName={studentName} onLogout={() => { supabase.auth.signOut(); setScreen("home"); }} />}
      </div>
      {screen !== "form" && <BottomNav active={screen} navigate={navigate} />}
      {cancelTarget && (
        <div className="modal-backdrop" role="presentation" onClick={() => setCancelTarget(null)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="cancel-title" onClick={(event) => event.stopPropagation()}>
            <div className="modal-icon"><Icon name="help" size={25} /></div>
            <strong id="cancel-title">Batalkan booking?</strong>
            <p>Yakin batalkan booking <b>{cancelTarget.roomId}</b> ini? Ruangan akan kembali tersedia.</p>
            <div className="modal-actions">
              <button className="button button-secondary" onClick={() => setCancelTarget(null)}>Tidak</button>
              <button className="button button-danger" onClick={cancelBooking}>Ya, Batalkan</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function LoginScreen({ onAuth }: { onAuth: (mode: "login" | "signup", email: string, password: string) => Promise<string | null> }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail.endsWith("@student.president.ac.id")) { setError("Gunakan email mahasiswa President University"); return; }
    if (password.length < 8) { setError("Password minimal 8 karakter."); return; }
    setBusy(true);
    const failure = await onAuth(mode, normalizedEmail, password);
    setBusy(false);
    setError(failure ?? "");
  };
  return (
    <main className="login-screen">
      <div className="login-brand"><UniversityLogo light large /></div>
      <section className="login-panel">
        <span className="eyebrow">Student Access</span>
        <h1>President University<br />Room Booking</h1>
        <p>Masuk untuk melihat ketersediaan dan memesan ruangan kampus secara real-time.</p>
        <form className="login-form" onSubmit={submit}>
          <label>Email Mahasiswa
            <input type="email" autoComplete="email" value={email} onChange={(event) => { setEmail(event.target.value); setError(""); }} placeholder="nama@student.president.ac.id" />
          </label>
          <label>Password
            <input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Minimal 8 karakter" />
          </label>
          {error && <div className="form-error"><Icon name="info" size={17} />{error}</div>}
          <button className="button button-primary button-large" type="submit" disabled={!email.trim() || !password || busy}>{busy ? "Memproses..." : mode === "login" ? "Masuk" : "Buat Akun"} <Icon name="chevron" /></button>
          <button className="link-button" type="button" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(""); }}>{mode === "login" ? "Belum punya akun? Daftar" : "Sudah punya akun? Masuk"}</button>
        </form>
        <small>Login menggunakan akun mahasiswa President University</small>
      </section>
    </main>
  );
}

function HomeScreen({
  category, setCategory, query, setQuery, roomGroups, getStatus, openRoom, bookingCount, onBookings, onProfile, studentName, stats, date, setDate,
}: {
  category: Category; setCategory: (category: Category) => void; query: string; setQuery: (query: string) => void;
  roomGroups: Record<string, Room[]>; getStatus: (room: Room) => "available" | "booked" | "maintenance";
  openRoom: (room: Room) => void; bookingCount: number; onBookings: () => void; onProfile: () => void; studentName: string;
  stats: { total: number; free: number; mine: number; usage: number }; date: string; setDate: (date: string) => void;
}) {
  const categories: Category[] = ["Building B", "Building A"];
  return (
    <>
      <AppHeader onProfile={onProfile} studentName={studentName} />
      <section className="home-intro">
        <span>{greeting()}</span>
        <h1>Temukan ruang idealmu.</h1>
        <div className="search-box"><Icon name="search" /><input aria-label="Cari ruangan" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari nomor atau nama ruangan" />{query && <button onClick={() => setQuery("")} aria-label="Hapus pencarian"><Icon name="close" size={17} /></button>}</div>
        {bookingCount > 0 && <button className="active-summary" onClick={onBookings}><div><Icon name="calendar" /></div><p><strong>{bookingCount} booking aktif</strong><span>Semua jadwalmu tersimpan dan sinkron.</span></p><Icon name="chevron" size={18} /></button>}
      </section>
      <section className="stats" aria-label="Ringkasan ketersediaan">
        <div><span>Total ruangan</span><strong>{stats.total}</strong></div>
        <div><span>Ruangan masih tersedia</span><strong>{stats.free}</strong></div>
        <div><span>Tingkat penggunaan</span><strong>{stats.usage}%</strong></div>
        <div><span>Booking saya</span><strong>{stats.mine}</strong></div>
        <label className="date-picker">Tanggal<input type="date" min={today} value={date} onChange={(event) => event.target.value && setDate(event.target.value)} /></label>
      </section>
      <section className="content-section">
        <ContactCard />
        <div className="section-heading"><div><span>Lokasi</span><h2>Pilih ruangan</h2></div><div className="live-indicator"><i /> Live</div></div>
        <div className="tabs" role="tablist">
          {categories.map((item) => <button role="tab" aria-selected={category === item} className={category === item ? "tab active" : "tab"} key={item} onClick={() => { setCategory(item); setQuery(""); }}>{categoryLabels[item]}</button>)}
        </div>
        {Object.entries(roomGroups).length ? Object.entries(roomGroups).map(([floor, floorRooms]) => (
          <div className="floor-group" key={floor}>
            <div className="floor-title"><strong>{floor}</strong><span>{floorRooms.length} ruangan</span></div>
            <div className="room-grid">
              {floorRooms.map((room) => {
                const status = getStatus(room);
                return (
                  <button className="room-card" onClick={() => openRoom(room)} key={room.id}>
                    <div className={`room-icon room-icon-${status}`}><Icon name="building" size={19} /></div>
                    <div className="room-info"><strong>{room.name}</strong><span><Icon name="people" size={14} /> {room.capacity ? `${room.capacity} orang` : "Belum terdata"}</span></div>
                    <StatusBadge status={status} />
                  </button>
                );
              })}
            </div>
          </div>
        )) : <div className="empty-state"><div><Icon name="search" size={26} /></div><strong>Ruangan tidak ditemukan</strong><p>Coba gunakan nomor atau nama ruangan lain.</p></div>}
      </section>
    </>
  );
}

function DetailScreen({ room, status, selectedSlots, setSelectedSlots, bookings, date, back, book }: {
  room: Room; status: "available" | "booked" | "maintenance"; selectedSlots: string[];
  setSelectedSlots: (slots: string[]) => void; bookings: Booking[]; date: string; back: () => void; book: () => void;
}) {
  const bookedSlots = bookedSlotsFor(room, date, bookings);
  const first = selectedSlots[0];
  const last = selectedSlots[selectedSlots.length - 1];
  const toggle = (slot: string) => {
    if (selectedSlots.length === 1 && first === slot) setSelectedSlots([]);
    else if (selectedSlots.length && slot === hourEnd(last)) setSelectedSlots([...selectedSlots, slot]);
    else if (selectedSlots.length && hourEnd(slot) === first) setSelectedSlots([slot, ...selectedSlots]);
    else setSelectedSlots([slot]);
  };
  const freeCount = room.maintenance ? 0 : timeSlots.filter((slot) => !bookedSlots.has(slot) && !isPastSlot(date, slot)).length;
  return (
    <>
      <AppHeader title="Detail Ruangan" subtitle={room.name} back={back} />
      <section className="room-hero">
        <div className="hero-pattern"><Icon name="building" size={58} /></div>
        <div className="hero-content"><div><span>{categoryLabels[room.category]} · {room.floor}</span><h1>{room.name}</h1></div><StatusBadge status={status} /></div>
      </section>
      <section className="detail-content">
        <div className="capacity-row">
          <div className="info-chip"><Icon name="people" /><p><span>Kapasitas</span><strong>{room.capacity ? `${room.capacity} orang` : "Belum terdata"}</strong></p></div>
          <div className="info-chip"><Icon name="clock" /><p><span>Jam buka</span><strong>08.00–19.00</strong></p></div>
        </div>
        <div className="detail-section"><div className="section-heading compact"><div><span>Fasilitas</span><h2>Yang tersedia</h2></div></div><div className="facility-list">{room.facilities.map((facility) => <span key={facility}><Icon name={facility === "Wi-Fi" ? "wifi" : "check"} size={15} />{facility}</span>)}</div></div>
        <div className="detail-section">
          <div className="section-heading compact"><div><span>{new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}</span><h2>Pilih waktu tersedia</h2></div><div className="legend"><i className="available-dot" />Real-time</div></div>
          <div className="slot-grid">
            {timeSlots.map((slot) => {
              const inClass = classSlotsFor(room, date).has(slot);
              const taken = room.maintenance || bookedSlots.has(slot) || isPastSlot(date, slot);
              const chosen = selectedSlots.includes(slot);
              return <button id={`slot-${room.id}-${slot.replace(":", "")}`} key={`${room.id}-${date}-${slot}`} aria-pressed={chosen} disabled={taken} className={`slot ${taken ? "booked" : ""} ${chosen ? "selected" : ""}`} onClick={() => toggle(slot)}><span>{slot}</span><small>{inClass ? "Kuliah" : `– ${hourEnd(slot)}`}</small></button>;
            })}
          </div>
          {freeCount
            ? <p className="slot-help"><Icon name="info" size={16} /> Pilih jam mulai, lalu ketuk jam berikutnya untuk menambah durasi. Slot merah sudah terisi atau dipakai kuliah.</p>
            : <div className="no-slots"><Icon name="calendar" /><div><strong>Tidak ada slot tersedia</strong><span>Coba pilih tanggal atau ruangan lain.</span></div></div>}
        </div>
        <ContactCard />
      </section>
      <div className="sticky-action">
        <div><span>Waktu dipilih</span><strong>{selectedSlots.length ? `${first}–${hourEnd(last)} · ${selectedSlots.length} jam` : "Belum dipilih"}</strong></div>
        <button className="button button-primary" disabled={!selectedSlots.length} onClick={book}>Book Now</button>
      </div>
    </>
  );
}

function BookingForm({ room, selectedSlots, bookings, date, defaultName, onCancel, onConfirm }: {
  room: Room; selectedSlots: string[]; bookings: Booking[]; date: string; defaultName: string; onCancel: () => void; onConfirm: (booking: Omit<Booking, "id">) => Promise<string | null>;
}) {
  const [busy, setBusy] = useState(false);
  const start = selectedSlots[0] ?? "";
  const end = selectedSlots.length ? hourEnd(selectedSlots[selectedSlots.length - 1]) : "";
  const [name, setName] = useState(defaultName);
  const [purpose, setPurpose] = useState("");
  const [error, setError] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !purpose.trim() || !start) {
      setError("Lengkapi nama pemesan dan keperluan.");
      return;
    }
    const taken = bookedSlotsFor(room, date, bookings);
    if (room.maintenance || selectedSlots.some((t) => taken.has(t))) {
      setError("Jam ini sudah tidak tersedia. Kembali dan pilih jam lain.");
      return;
    }
    setBusy(true);
    const failure = await onConfirm({ roomId: room.id, name, purpose, date, start, end });
    setBusy(false);
    if (failure) setError(failure);
  };
  return (
    <>
      <AppHeader title="Form Booking" subtitle={room.name} back={onCancel} />
      <form className="booking-form" onSubmit={submit}>
        <div className="booking-room-summary"><div className="room-icon room-icon-available"><Icon name="building" /></div><div><span>{categoryLabels[room.category]} · {room.floor}</span><strong>{room.name}</strong></div><StatusBadge status="available" /></div>
        <div className="form-section"><div className="form-section-title"><span>01</span><div><strong>Informasi pemesan</strong><p>Data penanggung jawab ruangan</p></div></div>
          <label>Nama pemesan<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Masukkan nama lengkap" /></label>
          <label>Keperluan<textarea value={purpose} onChange={(event) => setPurpose(event.target.value)} placeholder="Contoh: Diskusi kelompok mata kuliah..." rows={3} /></label>
        </div>
        <div className="form-section"><div className="form-section-title"><span>02</span><div><strong>Jadwal terpilih</strong><p>Sesuai pilihan Anda di halaman sebelumnya</p></div></div>
          <div className="schedule-summary">
            <div><span>Tanggal</span><strong>{new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</strong></div>
            <div><span>Waktu</span><strong>{start}–{end} · {selectedSlots.length} jam</strong></div>
          </div>
          <button type="button" className="link-button" onClick={onCancel}>Ubah jadwal</button>
        </div>
        {error && <div className="form-error"><Icon name="info" size={17} />{error}</div>}
        <div className="form-actions"><button type="button" className="button button-secondary" onClick={onCancel}>Batal</button><button className="button button-primary" type="submit" disabled={busy}>Confirm Booking <Icon name="check" /></button></div>
      </form>
    </>
  );
}

function BookingsScreen({ bookings, onCancel, onAction, onBrowse, toast }: { bookings: Booking[]; onCancel: (booking: Booking) => void; onAction: (fn: "confirm_booking" | "check_in_booking", booking: Booking) => void; onBrowse: () => void; toast: string }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const mmss = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;
  const statusBox = (b: Booking) => {
    const start = b.startTs ?? 0;
    if (b.status === "pending") return <div className="action-box warn"><span>Konfirmasi dalam {mmss(Math.max(0, (b.confirmDeadline ?? 0) - now))} atau booking dibatalkan otomatis</span><button className="button button-primary" onClick={() => onAction("confirm_booking", b)}>Konfirmasi</button></div>;
    if (b.status === "confirmed") {
      return now >= start - CHECKIN_BEFORE
        ? <div className="action-box warn"><span>Check-in sebelum {mmss(Math.max(0, start + CHECKIN_GRACE - now))} atau ruangan dilepas</span><button className="button button-primary" onClick={() => onAction("check_in_booking", b)}>Check-in</button></div>
        : <div className="action-box"><span>Terkonfirmasi. Check-in dibuka 1 menit sebelum {b.start}.</span></div>;
    }
    return <div className="action-box ok"><span>Sudah check-in</span></div>;
  };
  return (
    <>
      <AppHeader />
      <section className="standard-page">
        <div className="page-intro"><span>Jadwal saya</span><h1>My Bookings</h1><p>Kelola semua pemesanan ruangan aktifmu.</p></div>
        {toast && <div className="toast"><Icon name="check" size={18} />{toast}</div>}
        {bookings.length ? <div className="booking-list">{bookings.map((booking) => (
          <article className="booking-card" key={booking.id}>
            <div className="booking-date"><strong>{new Date(`${booking.date}T00:00:00`).getDate()}</strong><span>{new Date(`${booking.date}T00:00:00`).toLocaleDateString("id-ID", { month: "short" })}</span></div>
            <div className="booking-main"><div><StatusBadge status="booked" /><span className="booking-code">#{String(booking.id).slice(-5)}</span></div><h2>{booking.roomId}</h2><p>{booking.purpose}</p><div className="booking-meta"><span><Icon name="clock" size={15} />{booking.start}–{booking.end}</span><span><Icon name="building" size={15} />{rooms.find((room) => room.id === booking.roomId)?.floor}</span></div><button className="cancel-link" onClick={() => onCancel(booking)}>Cancel Booking</button></div>
          {statusBox(booking)}
          </article>
        ))}</div> : <div className="empty-state spacious"><div><Icon name="empty" size={30} /></div><strong>Belum ada booking</strong><p>Ruangan yang kamu pesan akan muncul di sini.</p><button className="button button-primary" onClick={onBrowse}>Cari Ruangan</button></div>}
      </section>
    </>
  );
}

function NotificationsScreen() {
  return (
    <>
      <AppHeader />
      <section className="standard-page"><div className="page-intro"><span>Pusat informasi</span><h1>Notifikasi</h1><p>Update terbaru seputar booking ruanganmu.</p></div>
        <div className="notification-card unread"><div><Icon name="bell" /></div><p><strong>Sistem booking siap digunakan</strong><span>Status ruangan diperbarui secara real-time. Kamu tidak perlu refresh halaman.</span><small>Baru saja</small></p></div>
        <div className="notification-card"><div><Icon name="info" /></div><p><strong>Pengingat penggunaan ruangan</strong><span>Pastikan ruangan ditinggalkan dalam keadaan rapi setelah digunakan.</span><small>Hari ini</small></p></div>
      </section>
    </>
  );
}

function ProfileScreen({ onLogout, studentEmail, studentName }: { onLogout: () => void; studentEmail: string; studentName: string }) {
  const [panel, setPanel] = useState<"account" | "help" | "about" | null>(null);
  return (
    <>
      <AppHeader />
      <section className="standard-page"><div className="page-intro"><span>Akun</span><h1>Profil</h1></div>
        <div className="profile-card"><div className="profile-avatar">{studentName.slice(0, 2).toUpperCase()}</div><div><strong>{studentName}</strong><span>President University Student</span><small>{studentEmail}</small></div></div>
        <div className="menu-list">
          <button onClick={() => setPanel(panel === "account" ? null : "account")}><span><Icon name="user" />Informasi akun</span><Icon name="chevron" /></button>
          <button onClick={() => setPanel(panel === "help" ? null : "help")}><span><Icon name="help" />Bantuan & FAQ</span><Icon name="chevron" /></button>
          <button onClick={() => setPanel(panel === "about" ? null : "about")}><span><Icon name="info" />Tentang aplikasi</span><Icon name="chevron" /></button>
          <button className="logout" onClick={onLogout}><span><Icon name="logout" />Keluar</span><Icon name="chevron" /></button>
        </div>
        {panel && <div className="profile-panel">
          <strong>{panel === "account" ? "Informasi akun" : panel === "help" ? "Bantuan & FAQ" : "Tentang aplikasi"}</strong>
          <p>{panel === "account" ? "Akun terverifikasi sebagai mahasiswa aktif President University." : panel === "help" ? "Butuh bantuan? Hubungi Student Affairs melalui helpdesk kampus." : "Aplikasi booking ruangan real-time resmi untuk komunitas President University."}</p>
        </div>}
        <p className="version">President University Room Booking · v1.0</p>
      </section>
    </>
  );
}
