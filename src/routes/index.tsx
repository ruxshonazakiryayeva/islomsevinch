import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { translations, type Lang } from "@/lib/i18n";
import heroBg from "@/assets/hero-bg.jpg";
import venueExterior from "@/assets/venue-exterior.jpg";
import venueInterior from "@/assets/venue-interior.jpg";
import coupleImg from "@/assets/couple.jpg";
import bouquetImg from "@/assets/bouquet.jpg";
import ringsImg from "@/assets/rings.jpg";
import floralArch from "@/assets/floral-arch.jpg";
import floralCorner from "@/assets/floral-corner.png";
import {
  MapPin, Clock, Shirt, Sparkles, Heart, Copy, Check,
  ChevronDown, Send, Users, Calendar as CalendarIcon,
  Music, VolumeX, Lock,
} from "lucide-react";

const MUSIC_VIDEO_ID = "2Bc9ET7XGDg";
const ADMIN_PASSWORD = "1317";
const MAIN_SITE_URL = "https://webinvite-six.vercel.app/";
const INVITATION_KEY = "islom_sevinch";

export const Route = createFileRoute("/")({
  component: InvitationPage,
});

const WEDDING_DATE = new Date("2026-08-17T18:00:00+05:00");
const MAP_URL = "https://yandex.uz/maps/-/CTeMiV~N";

type Rsvp = {
  id: string;
  guest_name: string;
  guests_count: number;
  attending: boolean;
  comment: string | null;
  created_at: string;
};

function useCountdown(target: Date) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const diff = Math.max(0, target.getTime() - now.getTime());
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff / 3600000) % 24);
  const minutes = Math.floor((diff / 60000) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

function LangSwitcher({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  const langs: Lang[] = ["uz", "ru", "en"];
  return (
    <div className="fixed top-4 right-4 z-50 flex gap-1 rounded-full border border-[--gold]/30 bg-cream/90 px-2 py-1 backdrop-blur-md shadow-soft">
      {langs.map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          className={`px-3 py-1 text-xs tracking-widest uppercase rounded-full transition-all ${
            lang === l ? "bg-[--gold] text-primary-foreground" : "text-foreground/70 hover:text-foreground"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

function GoldDivider({ children }: { children?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-center gap-3 text-[--gold] my-4">
      <span className="h-px w-16 bg-gradient-to-r from-transparent to-[--gold]" />
      {children ?? <span className="text-lg">✦</span>}
      <span className="h-px w-16 bg-gradient-to-l from-transparent to-[--gold]" />
    </div>
  );
}

function SectionTitle({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="text-center mb-10">
      <p className="text-xs tracking-[0.3em] text-[--gold] mb-3">{kicker}</p>
      <h2 className="text-4xl md:text-5xl font-serif">{title}</h2>
      <GoldDivider />
    </div>
  );
}

function InvitationPage() {
  const [lang, setLang] = useState<Lang>("uz");
  const [opened, setOpened] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const t = translations[lang];
  const c = useCountdown(WEDDING_DATE);

  // RSVP form
  const [name, setName] = useState("");
  const [count, setCount] = useState(1);
  const [attending, setAttending] = useState<boolean | null>(null);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Guest list
  const [rsvps, setRsvps] = useState<Rsvp[]>([]);
  const loadRsvps = () => {
    supabase
      .from("invitation_rsvp")
      .select("*")
      .eq("invitation", INVITATION_KEY)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) { console.error("[rsvp] load error", error); return; }
        setRsvps(
          (data || []).map((row: any) => ({
            id: row.id,
            guest_name: row.name,
            guests_count: row.guests ?? 1,
            attending: row.attendance === "yes",
            comment: row.comment,
            created_at: row.created_at,
          })),
        );
      });
  };
  useEffect(() => { loadRsvps(); }, []);

  const stats = useMemo(() => {
    const confirmed = rsvps.filter((r) => r.attending);
    const declined = rsvps.filter((r) => !r.attending);
    const totalGuests = confirmed.reduce((s, r) => s + r.guests_count, 0);
    return { total: totalGuests, confirmed: confirmed.length, declined: declined.length };
  }, [rsvps]);

  const [copied, setCopied] = useState(false);
  const shareUrl = typeof window !== "undefined" ? window.location.href : "";
  const shareText = `${t.names} — ${t.dateLine}`;

  // Admin gate
  const [adminOverlay, setAdminOverlay] = useState(false);
  const [adminPass, setAdminPass] = useState("");
  const [adminErr, setAdminErr] = useState(false);
  const [adminDash, setAdminDash] = useState(false);
  const tryAdminLogin = () => {
    if (adminPass === ADMIN_PASSWORD) {
      setAdminOverlay(false);
      setAdminErr(false);
      loadRsvps();
      setAdminDash(true);
    } else {
      setAdminErr(true);
    }
  };

  async function submitRsvp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim() || attending === null) return;
    setSubmitting(true);
    const { error } = await supabase.from("invitation_rsvp").insert({
      invitation: INVITATION_KEY,
      name: name.trim().slice(0, 100),
      guests: count,
      attendance: attending ? "yes" : "no",
      comment: comment.trim() ? comment.trim().slice(0, 500) : null,
    });
    setSubmitting(false);
    if (error) { setError(error.message); return; }
    setSubmitted(true);
    setName(""); setCount(1); setAttending(null); setComment("");
  }

  // Calendar grid (Aug 2026 starts on Saturday)
  const calendarDays = useMemo(() => {
    const first = new Date(2026, 7, 1); // Aug 1, 2026 = Saturday
    const startWeekday = (first.getDay() + 6) % 7; // Mon=0
    const daysInMonth = 31;
    const cells: (number | null)[] = [];
    for (let i = 0; i < startWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      <LangSwitcher lang={lang} setLang={setLang} />

      {/* Music player (hidden YouTube iframe) */}
      {opened && (
        <div className="fixed bottom-5 right-5 z-50">
          <button
            onClick={() => setMusicOn((m) => !m)}
            title={musicOn ? t.musicOn : t.musicOff}
            className="w-12 h-12 rounded-full bg-gradient-to-br from-[--gold] to-[oklch(0.5_0.11_45)] text-primary-foreground shadow-elegant flex items-center justify-center hover:scale-110 transition-transform"
          >
            {musicOn ? <Music className="w-5 h-5 animate-pulse" /> : <VolumeX className="w-5 h-5" />}
          </button>
          {musicOn && (
            <iframe
              title="wedding-music"
              className="absolute w-0 h-0 opacity-0 pointer-events-none"
              src={`https://www.youtube.com/embed/${MUSIC_VIDEO_ID}?autoplay=1&loop=1&playlist=${MUSIC_VIDEO_ID}&controls=0&modestbranding=1`}
              allow="autoplay; encrypted-media"
            />
          )}
        </div>
      )}


      {/* HERO / LOCK SCREEN */}
      <section
        className="relative min-h-screen flex flex-col items-center justify-center px-6 text-center"
        style={{
          backgroundImage: `linear-gradient(180deg, oklch(0.985 0.008 75 / 0.75), oklch(0.985 0.008 75 / 0.9)), url(${heroBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        {/* Decorative floral corners */}
        <img src={floralCorner} alt="" aria-hidden="true" className="pointer-events-none absolute top-0 left-0 w-40 md:w-64 opacity-80 select-none" />
        <img src={floralCorner} alt="" aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 w-40 md:w-64 opacity-80 select-none rotate-180" />

        <p className="text-xs tracking-[0.3em] text-[--gold] mb-6 animate-fade-up">{t.inviteBadge}</p>
        <h1 className="font-script text-6xl md:text-8xl text-[--gold] leading-none animate-fade-up mb-4">
          {t.names}
        </h1>
        <GoldDivider><Heart className="w-4 h-4 fill-[--gold] text-[--gold]" /></GoldDivider>
        <p className="text-sm md:text-base tracking-widest uppercase text-muted-foreground mt-2 animate-fade-up">
          {t.dateLine}
        </p>

        {!opened ? (
          <button
            onClick={() => { setOpened(true); setMusicOn(true); }}
            className="mt-12 group flex flex-col items-center gap-3 animate-float-slow"
          >
            <span className="flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-[--gold] to-[oklch(0.5_0.11_45)] text-primary-foreground shadow-elegant transition-transform group-hover:scale-110">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="w-8 h-8">
                <rect x="5" y="11" width="14" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 118 0v4" />
              </svg>
            </span>
            <span className="text-sm tracking-widest text-[--gold] uppercase mt-2">
              {lang === "uz" ? "Qulfchani bosib, taklifnomani oching" : lang === "ru" ? "Нажмите замок, чтобы открыть" : "Tap the lock to open"}
            </span>
          </button>
        ) : (
          <div className="mt-12 flex flex-col items-center gap-2 text-[--gold] animate-fade-up">
            <ChevronDown className="w-6 h-6 animate-bounce" />
            <span className="text-xs tracking-widest uppercase">{t.scrollDown}</span>
          </div>
        )}
      </section>

      {opened && (
        <>
          {/* COUNTDOWN */}
          <section className="py-20 px-6 text-center">
            <p className="text-xs tracking-[0.3em] text-[--gold] mb-3">{t.countdownTitle}</p>
            <GoldDivider />
            <div className="mt-8 flex justify-center gap-3 md:gap-6 flex-wrap">
              {[
                { v: c.days, l: t.days },
                { v: c.hours, l: t.hours },
                { v: c.minutes, l: t.minutes },
                { v: c.seconds, l: t.seconds },
              ].map((item, i) => (
                <div key={i} className="flex flex-col items-center min-w-[70px] md:min-w-[100px] rounded-2xl border border-[--gold]/20 bg-card px-4 py-5 shadow-soft">
                  <span className="font-serif text-4xl md:text-6xl text-[--gold]">{String(item.v).padStart(2, "0")}</span>
                  <span className="text-[10px] md:text-xs tracking-widest uppercase text-muted-foreground mt-2">{item.l}</span>
                </div>
              ))}
            </div>

            <div className="max-w-xl mx-auto mt-16">
              <h3 className="font-serif text-3xl mb-4">{t.dearGuests}</h3>
              <p className="text-muted-foreground leading-relaxed">{t.dearGuestsText}</p>
            </div>
          </section>

          {/* CALENDAR */}
          <section className="py-20 px-6 bg-[--secondary]/40">
            <SectionTitle kicker={t.calendarKicker} title={t.calendarTitle} />
            <div className="max-w-md mx-auto rounded-3xl bg-card border border-[--gold]/20 shadow-elegant p-6 md:p-8">
              <div className="text-center mb-6">
                <p className="font-serif text-2xl tracking-widest text-[--gold]">{t.monthYear}</p>
              </div>
              <div className="grid grid-cols-7 gap-2 text-center text-xs tracking-widest text-muted-foreground mb-3">
                {t.weekdays.map((w) => <div key={w}>{w}</div>)}
              </div>
              <div className="grid grid-cols-7 gap-2 text-center">
                {calendarDays.map((d, i) => (
                  <div
                    key={i}
                    className={`aspect-square flex items-center justify-center rounded-full text-sm ${
                      d === 17
                        ? "bg-gradient-to-br from-[--gold] to-[oklch(0.5_0.11_45)] text-primary-foreground font-semibold relative"
                        : d ? "text-foreground/80" : "text-transparent"
                    }`}
                  >
                    {d === 17 ? (
                      <span className="relative flex items-center justify-center">
                        <Heart className="w-8 h-8 absolute fill-current opacity-30" />
                        <span className="relative">{d}</span>
                      </span>
                    ) : d}
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-center gap-2 mt-6 text-xs text-muted-foreground">
                <Heart className="w-3 h-3 fill-[--gold] text-[--gold]" /> {t.heartCaption}
              </div>
            </div>
          </section>

          {/* DETAILS */}
          <section className="py-20 px-6">
            <SectionTitle kicker={t.detailsKicker} title={t.detailsTitle} />
            <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
              {[
                { icon: MapPin, title: t.address, value: t.addressValue, extra: <a href={MAP_URL} target="_blank" rel="noopener" className="text-[--gold] text-sm mt-2 inline-block hover:underline">{t.openMap}</a> },
                { icon: Clock, title: t.time, value: t.timeValue, extra: <p className="text-xs text-muted-foreground mt-2">{t.doorsOpen}</p> },
                { icon: Shirt, title: t.dressCode, value: t.dressCodeValue },
                { icon: Sparkles, title: t.format, value: t.formatValue, extra: <p className="text-xs text-muted-foreground mt-2">{t.formatSub}</p> },
              ].map((item, i) => (
                <div key={i} className="flex gap-4 rounded-2xl bg-card border border-[--gold]/15 p-6 shadow-soft">
                  <div className="flex-shrink-0 w-12 h-12 rounded-full bg-gradient-to-br from-[--gold]/20 to-[--blush]/30 flex items-center justify-center text-[--gold]">
                    <item.icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-serif text-xl mb-1">{item.title}</h4>
                    <p className="text-sm text-muted-foreground leading-relaxed">{item.value}</p>
                    {item.extra}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-center text-sm text-muted-foreground max-w-xl mx-auto mt-10 italic">{t.thanksNote}</p>
          </section>

          {/* VENUE PHOTOS */}
          <section className="py-20 px-6 bg-[--secondary]/40">
            <SectionTitle kicker={t.venueKicker} title={t.venueTitle} />
            <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto">
              {[
                { img: venueExterior, label: t.exterior },
                { img: venueInterior, label: t.interior },
              ].map((v, i) => (
                <div key={i} className="group relative overflow-hidden rounded-3xl shadow-elegant">
                  <img src={v.img} alt={v.label} loading="lazy" width={1280} height={896} className="w-full h-72 md:h-96 object-cover transition-transform duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-6 text-white">
                    <p className="font-serif text-2xl">{v.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* GALLERY / MOMENTS */}
          <section className="py-20 px-6 relative overflow-hidden">
            <img src={floralCorner} alt="" aria-hidden="true" className="pointer-events-none absolute -top-8 -right-10 w-56 opacity-60 rotate-90 select-none" />
            <SectionTitle kicker={t.galleryKicker} title={t.galleryTitle} />
            <p className="text-center text-muted-foreground max-w-xl mx-auto -mt-4 mb-10 italic">{t.galleryIntro}</p>
            <div className="max-w-5xl mx-auto grid grid-cols-6 gap-4 auto-rows-[140px] md:auto-rows-[200px]">
              <div className="col-span-6 md:col-span-4 row-span-2 rounded-3xl overflow-hidden shadow-elegant group">
                <img src={coupleImg} alt="Kelin va kuyov" loading="lazy" width={1280} height={896}
                     className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
              </div>
              <div className="col-span-3 md:col-span-2 rounded-3xl overflow-hidden shadow-soft group">
                <img src={bouquetImg} alt="Kelin guldastasi" loading="lazy" width={1024} height={1024}
                     className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
              </div>
              <div className="col-span-3 md:col-span-2 rounded-3xl overflow-hidden shadow-soft group">
                <img src={ringsImg} alt="Uzuklar" loading="lazy" width={1024} height={1024}
                     className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
              </div>
              <div className="col-span-6 rounded-3xl overflow-hidden shadow-elegant group relative">
                <img src={floralArch} alt="Gulli arka" loading="lazy" width={1280} height={896}
                     className="w-full h-64 md:h-80 object-cover transition-transform duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
                <p className="absolute bottom-5 left-6 font-script text-3xl md:text-4xl text-white drop-shadow-lg">{t.names}</p>
              </div>
            </div>
          </section>


          {/* LOCATION */}
          <section className="py-20 px-6">
            <SectionTitle kicker={t.locationKicker} title={t.locationTitle} />
            <div className="max-w-2xl mx-auto rounded-3xl bg-card border border-[--gold]/20 shadow-elegant p-8 text-center">
              <div className="flex justify-center mb-4">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[--gold] to-[oklch(0.5_0.11_45)] flex items-center justify-center text-primary-foreground">
                  <MapPin className="w-6 h-6" />
                </div>
              </div>
              <p className="text-sm text-muted-foreground mb-6">{t.addressValue}</p>
              <a
                href={MAP_URL}
                target="_blank"
                rel="noopener"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[--gold] to-[oklch(0.5_0.11_45)] text-primary-foreground shadow-elegant hover:opacity-90 transition"
              >
                <MapPin className="w-4 h-4" /> {t.buildRoute}
              </a>
            </div>
          </section>

          {/* RSVP */}
          <section className="py-20 px-6 bg-[--secondary]/40">
            <SectionTitle kicker={t.rsvpKicker} title={t.rsvpTitle} />
            <div className="max-w-lg mx-auto rounded-3xl bg-card border border-[--gold]/20 shadow-elegant p-8">
              {submitted ? (
                <div className="text-center py-8">
                  <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-[--gold] to-[oklch(0.5_0.11_45)] flex items-center justify-center text-primary-foreground mb-4">
                    <Check className="w-8 h-8" />
                  </div>
                  <p className="font-serif text-2xl">{t.thanksRsvp}</p>
                </div>
              ) : (
                <form onSubmit={submitRsvp} className="space-y-5">
                  <div>
                    <label className="text-sm text-muted-foreground">{t.guestName} <span className="text-destructive">*</span></label>
                    <input
                      required maxLength={100} value={name} onChange={(e) => setName(e.target.value)}
                      className="w-full mt-2 px-4 py-3 rounded-xl border border-input bg-background focus:outline-none focus:ring-2 focus:ring-[--gold]/40"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">{t.guestsCount}</label>
                    <div className="flex items-center gap-4 mt-2">
                      <button type="button" onClick={() => setCount(Math.max(1, count - 1))} className="w-10 h-10 rounded-full border border-[--gold]/30 hover:bg-[--gold]/10">−</button>
                      <span className="text-2xl font-serif w-8 text-center">{count}</span>
                      <button type="button" onClick={() => setCount(Math.min(10, count + 1))} className="w-10 h-10 rounded-full border border-[--gold]/30 hover:bg-[--gold]/10">+</button>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">{t.attending} <span className="text-destructive">*</span></label>
                    <div className="grid grid-cols-2 gap-3 mt-2">
                      <button type="button" onClick={() => setAttending(true)} className={`px-4 py-3 rounded-xl border transition ${attending === true ? "bg-gradient-to-br from-[--gold] to-[oklch(0.5_0.11_45)] text-primary-foreground border-transparent" : "border-input hover:border-[--gold]/40"}`}>
                        ✓ {t.yes}
                      </button>
                      <button type="button" onClick={() => setAttending(false)} className={`px-4 py-3 rounded-xl border transition ${attending === false ? "bg-foreground text-background border-transparent" : "border-input hover:border-foreground/40"}`}>
                        ✗ {t.no}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">{t.comment}</label>
                    <textarea
                      maxLength={500} rows={3} value={comment} onChange={(e) => setComment(e.target.value)}
                      className="w-full mt-2 px-4 py-3 rounded-xl border border-input bg-background focus:outline-none focus:ring-2 focus:ring-[--gold]/40 resize-none"
                    />
                  </div>
                  {error && <p className="text-sm text-destructive">{error}</p>}
                  <button
                    type="submit" disabled={submitting || !name.trim() || attending === null}
                    className="w-full flex items-center justify-center gap-2 px-6 py-4 rounded-xl bg-gradient-to-r from-[--gold] to-[oklch(0.5_0.11_45)] text-primary-foreground shadow-elegant disabled:opacity-50 hover:opacity-90 transition"
                  >
                    {submitting ? t.submitting : t.submit} <Send className="w-4 h-4" />
                  </button>
                  <p className="text-xs text-muted-foreground text-center">* {t.required}</p>
                </form>
              )}
            </div>
          </section>

          {/* GIFTS */}
          <section className="py-20 px-6">
            <SectionTitle kicker={t.giftsKicker} title={t.giftsTitle} />
            <div className="max-w-2xl mx-auto text-center space-y-5 text-muted-foreground leading-relaxed">
              <p>{t.giftText1}</p>
              <p>{t.giftText2}</p>
              <p className="italic text-foreground/80 pt-4 border-t border-[--gold]/20">{t.danceNote}</p>
            </div>
          </section>

          {/* SHARE */}
          <section className="py-20 px-6 bg-[--secondary]/40">
            <SectionTitle kicker={t.shareKicker} title={t.shareTitle} />
            <div className="max-w-lg mx-auto text-center">
              <p className="text-muted-foreground mb-8">{t.shareIntro}</p>
              <div className="flex flex-wrap justify-center gap-3">
                <a href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener"
                   className="px-5 py-3 rounded-full bg-[oklch(0.6_0.12_240)] text-white shadow-soft hover:opacity-90">Telegram</a>
                <a href={`https://wa.me/?text=${encodeURIComponent(shareText + " " + shareUrl)}`} target="_blank" rel="noopener"
                   className="px-5 py-3 rounded-full bg-[oklch(0.65_0.15_155)] text-white shadow-soft hover:opacity-90">WhatsApp</a>
                <button
                  onClick={async () => {
                    await navigator.clipboard.writeText(shareUrl);
                    setCopied(true); setTimeout(() => setCopied(false), 2000);
                  }}
                  className="px-5 py-3 rounded-full border border-[--gold]/30 hover:bg-[--gold]/10 inline-flex items-center gap-2"
                >
                  {copied ? <><Check className="w-4 h-4" /> {t.copied}</> : <><Copy className="w-4 h-4" /> {t.copy}</>}
                </button>
              </div>
            </div>
          </section>

          {/* FINAL */}
          <section className="py-24 px-6 text-center bg-gradient-to-b from-transparent via-[--blush]/20 to-[--blush]/40">
            <GoldDivider><Heart className="w-4 h-4 fill-[--gold] text-[--gold]" /></GoldDivider>
            <h2 className="font-script text-5xl md:text-7xl text-[--gold] mt-6 mb-6">{t.names}</h2>
            <p className="max-w-xl mx-auto text-muted-foreground leading-relaxed">{t.finalTitle}</p>
            <p className="mt-8 text-sm tracking-widest uppercase text-foreground/70">{t.signOff}</p>
            <p className="mt-4 text-xs tracking-widest text-[--gold]">✦ {t.dateLine} ✦</p>
          </section>

          <footer className="relative py-10 px-6 text-center">
            <div className="flex flex-col items-center gap-3.5">
              <button
                type="button"
                className="admin-key"
                title="Admin"
                onClick={() => {
                  setAdminOverlay(true);
                  setAdminPass("");
                  setAdminErr(false);
                }}
              >
                <Lock className="h-4 w-4" />
              </button>
              <a href={MAIN_SITE_URL} target="_blank" rel="noopener noreferrer" className="wi-link-btn">
                WI
              </a>
            </div>
          </footer>

          {adminOverlay && (
            <div
              className="admin-overlay"
              onClick={(e) => { if (e.target === e.currentTarget) setAdminOverlay(false); }}
            >
              <div className="admin-box">
                <h3>Admin panel</h3>
                <label className="admin-box-label">Parol</label>
                <input
                  type="password"
                  value={adminPass}
                  onChange={(e) => setAdminPass(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && tryAdminLogin()}
                  autoFocus
                />
                {adminErr && <p className="admin-err">Parol noto'g'ri.</p>}
                <div className="admin-box-actions">
                  <button type="button" className="btn-back" onClick={() => setAdminOverlay(false)}>
                    Yopish
                  </button>
                  <button type="button" className="wi-link-btn admin-box-submit" onClick={tryAdminLogin}>
                    Kirish
                  </button>
                </div>
              </div>
            </div>
          )}

          {adminDash && (
            <div className="admin-dash">
              <div className="admin-dash-inner">
                <div className="admin-dash-head">
                  <h2>Admin panel</h2>
                  <button type="button" className="btn-back" onClick={() => setAdminDash(false)}>
                    Yopish
                  </button>
                </div>
                <div className="admin-stats">
                  <div className="admin-stat-card">
                    <b>{stats.confirmed + stats.declined}</b>
                    <span>Javoblar</span>
                  </div>
                  <div className="admin-stat-card">
                    <b>{stats.total}</b>
                    <span>Jami mehmonlar</span>
                  </div>
                </div>
                {rsvps.length === 0 ? (
                  <p className="admin-note">{t.emptyList}</p>
                ) : (
                  <div className="admin-rsvp-list">
                    {rsvps.map((r) => (
                      <div className="admin-rsvp-card" key={r.id}>
                        <div className="admin-rsvp-row">
                          <span className="admin-rsvp-name">{r.guest_name}</span>
                          <span className={"admin-rsvp-badge " + (r.attending ? "admin-rsvp-badge-yes" : "admin-rsvp-badge-no")}>
                            {r.attending ? "Ha, albatta" : "Afsuski, yo'q"}
                          </span>
                        </div>
                        <div className="admin-rsvp-row">
                          <span className="admin-rsvp-date">
                            {new Date(r.created_at).toLocaleString("uz-UZ")}
                          </span>
                          {r.attending && r.guests_count > 1 && (
                            <span className="admin-rsvp-guests">× {r.guests_count}</span>
                          )}
                        </div>
                        {r.comment && <p className="admin-rsvp-comment">{r.comment}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
