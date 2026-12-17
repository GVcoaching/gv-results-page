"use client";

import Image from "next/image";
import { Children, cloneElement, isValidElement, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

// ─── CONSTANTS ───────────────────────────────────────────────────────────────

const STARS = "★★★★★";
const AUDIT_URL = "https://health.gvcoaching.co.uk/";
const CALENDLY_URL = "https://calendly.com/georgegvcoaching/90-day-strategy-session";
// Sanchia's 9 month story video on YouTube.
const SANCHIA_9M_YT = "pXcK16mYv0I";
const TALK_ENQUIRY_URL = "mailto:george@gvcoaching.co.uk?subject=Talk%20enquiry";

type Result = {
  yt: string;
  name: string;
  role: string;
  // A short line in place of the full proof text, for a follow-on video
  // card when the person's photo card already tells the story.
  simple?: string;
  // Two or more videos of the same client at different points (e.g. 3 and 9
  // months in). The card shows a toggle and flips between them.
  stages?: Stage[];
  // The thumbnail has a dark strip down its left edge: zoom in slightly from the right to hide it.
  crop?: boolean;
};

type Stage = { label: string; yt: string; poster?: string; proof: Proof };

type Quote = {
  photo: string;
  wide?: boolean;
  desktopOnly?: boolean;
  fit?: "cover" | "contain";
  pos?: string;
  photoClass?: string;
  slideClass?: string;
  name: string;
  role: string;
};

// One source of truth for weight results. Kilos are supporting proof, never the
// headline: they render as the small stat line at the foot of each card.
// `over` is how long it took to lose; fill it in when known.
type Weight = { kg: string; st: string; over?: string; kept: string };

const WEIGHT: Record<string, Weight> = {
  "Kieran Kearns":   { kg: "35kg",  st: "5st 7lb",  kept: "over a year and counting" },
  "Vish":            { kg: "28kg",  st: "4st 5lb",  over: "7 months", kept: "over a year and counting" },
  "Rob Allen-Pugh":  { kg: "27kg",  st: "4st 3lb",  kept: "15 months and counting" },
  "Jaz":             { kg: "18kg",  st: "2st 11lb", kept: "over two years" },
  "Andrew Thompson": { kg: "14kg",  st: "2st 2lb",  kept: "7 months and counting" },
  "Ian Tilley":      { kg: "13kg",  st: "2st",      over: "4 months", kept: "over 10 months and counting" },
  "Dr Darren Hill":  { kg: "12kg",  st: "1st 12lb", kept: "7 months" },
  "Matt Hadman":     { kg: "12kg",  st: "1st 12lb", over: "6 months", kept: "over two years" },
  "Reece":           { kg: "7.5kg", st: "1st 2lb",  kept: "4 months" },
  "Mark Harris":     { kg: "12.5kg", st: "2st", kept: "10 months" },
  "Steve Want":      { kg: "6kg+",  st: "13lb+",    kept: "5 months and counting" },
  "Lash Saranna":    { kg: "6kg+",  st: "1st+",     kept: "10 months and counting" },
};

// Every result card reads the same way: the change at work or at home in their
// words, who they are, before and now, then the stat line underneath.
// `said: false` marks a headline that is a summary, not their exact words.
// `hook` is the result, shown as the headline; the headline (their words) then sits underneath it.
type Proof = { hook?: string; headline: string; said?: false; before?: string; now: string; stat?: string };

const PROOF: Record<string, Proof> = {
  "Mark Topley": { hook: "Over 10kg down, with loads more energy and focus.", headline: "I've got energy, I can focus, I feel stronger.",
    before: "Couldn't keep it going around a busy diary, with energy that crashed in the afternoon, no switching off, and a health change that never stuck",
    now: "Over 10kg down, health markers all significantly improved, more present, and a long term approach that fits travel, busy weeks and weeks in hotels" },
  "Dr Jassar El Jabouri": { hook: "8kg down. Not life changing, health changing.", headline: "Do it. I'm absolutely certain you'll benefit. I have no doubt.",
    before: "Every diet was exhaustion and starvation: lose the weight fast, then party time, with health never the priority",
    now: "Better sleep, a lower WHOOP age, more rest and days off that are actually days off. He's recommended George to his friends and family" },
  "Dr Sanchia Jauch": { hook: "Energy left for home, while leading 20 staff.", headline: "Recovery finally outweighing stress.",
    before: "A dentist, a practice owner, four kids and no energy left",
    now: "Leading six providers and twenty staff with the focus to run the practice at her best" },
  "Robbie Newton": { hook: "The best year his business has had in a long time.", headline: "I'm the captain again, steering the ship.",
    before: "Burnt out, with no brain space",
    now: "The best year the business has had in a long time, and present and happier at home" },
  "Matt Hadman": { hook: "Lost 12kg, and kept it off for over two years.", headline: "Working fewer hours, and getting more done.", said: false,
    before: "Never in control of his diet in his whole adult life",
    now: "Fewer hours, more productive, and in control of food while thinking about it less",
    stat: "Matt Hadman lost 10kg in his first four months, 12kg over six months together, and has kept it off for over two years and counting." },
  "Lukman": { hook: "His first patient complaint, dropped the next morning.", headline: "A week that would have wrecked me became a conversation instead.",
    before: "His first patient complaint, in one of the most stressful weeks he had had in dentistry",
    now: "Handled it calmly with the psychology work we had done, with WHOOP stress at its lowest that week, and the complaint was dropped the next morning",
    stat: "WHOOP stress at its lowest during that week." },
  "Vish": { hook: "28kg down in 7 months, and kept off for over a year.", headline: "Family members couldn't even recognise me.",
    before: "On crutches after ACL reconstruction, and used to two-hour gym slogs",
    now: "Fully recovered alongside his physio, training in short, sharp sessions, with pizza and burgers still in" },
  "Lash Saranna": { headline: "Pain from 9/10 to 3/10.",
    before: "Years of body pain after multiple surgeries",
    now: "A training routine and healthy habits that fit life as a busy CEO" },
  "Ian Tilley": { hook: "13kg down in 4 months, with sharper focus at work.", headline: "And it hasn't felt difficult.",
    now: "Higher energy, sharper focus, better business performance and more quality time with family" },
  "Rob Allen-Pugh": { hook: "27kg down, and kept off for 15 months.", headline: "My mentality with health and fitness used to be all or nothing.",
    before: "Stuck in the all-or-nothing cycle",
    now: "Consistency without extremes, and a routine that holds through busy periods" },
  "Kieran Kearns": { hook: "35kg down, and kept off for over a year.", headline: "Going to the root cause, and building my energy back up.",
    now: "The energy to perform at work and keep up with his son, and his first Wolf Run in over a decade" },
  "Mark Harris": { hook: "12.5kg down, and a 10 year goal finally hit.", headline: "You are what you repeatedly do.",
    before: "A goal set over ten years ago and never reached",
    now: "Goal achieved, at 13.2% body fat, with the right actions feeling easy",
    stat: "Mark Harris went from 96kg to 83.5kg, losing 12.5kg, and has kept it off for over 10 months and counting." },
  "Andrew Thompson": { hook: "14kg down, and resting heart rate down 20% to 30%.", headline: "Long-term health is the ROI. This was life-changing for me.",
    now: "Resting heart rate down by 20% to 30%, and running quicker in his forties than he did in his thirties" },
  "Dr Darren Hill": { hook: "12kg down, with his best ever VO2 max and HRV.", headline: "You've helped me remove the ceiling of what I thought I was capable of achieving.",
    now: "VO2 max and heart rate variability the highest they have ever been, resting heart rate the lowest" },
  "Reece": { hook: "His first ever half marathon, in 1 hour 49.", headline: "My first-ever half marathon. It was never even a target for me.",
    now: "His first half marathon, in 1 hour 49 minutes" },
  "Jaz": { hook: "18kg down, and kept off for over two years.", headline: "Mindset and fitness-wise, I'm the best I've ever been.",
    now: "Back to a weight he had not seen in four years, and enjoying it, which is what makes it last" },
  "Steve Want": { hook: "The energy to keep up with his four year old.", headline: "I've now got the energy to keep up with him.",
    before: "Crashing on the sofa after work",
    now: "Out on the trampoline with his four-year-old, stronger, with energy through the roof" },
  "Commercial Director": { hook: "Headhunted for a six figure role, three months in.", headline: "Big kudos to the mindset you helped me achieve, and the confidence I now have.",
    before: "Lacking the confidence to go for more",
    now: "Headhunted three months in, for a role paying well over six figures" },
  "Jacob": { hook: "Back pain from 7/10 down to 0/10.", headline: "Take the jump and work with George.",
    before: "Back pain at 7/10, spiking to 9/10, and anxious about standing for long periods",
    now: "Pain at 0/10, stronger, more confident and posture corrected",
    stat: "Back pain down from 7/10 to 0/10." },
  "Ben Rutter": { hook: "No more late night eating, with a new baby at home.", headline: "My mindset shift to not needing to overeat has been my biggest win.",
    before: "In a rut, having given up after various programmes",
    now: "The best fitness regime he has been on, with a new baby at home and no late-night eating" },
  "Sam Sneyd": { hook: "A lot more energy, three and a half months in.", headline: "The main benefit I've had is just a lot more energy.",
    now: "Three and a half months in, on a plan built around a busy lifestyle" },
  "Mani Konkon": { hook: "A plan that finally lasts, after years of failed attempts.", headline: "It became apparent quickly why my years had not been successful.",
    before: "Years of failed attempts",
    now: "A sustainable plan, and a shift in mentality around healthy living" },
  "Sana Ali": { headline: "George's coaching style and training programme truly encompasses this, and that is why I love it so much.",
    now: "Coaching that covers physical, mental and social wellbeing, the definition of health she was first taught at medical school" },
};

function statLine(name: string): string | undefined {
  if (PROOF[name]?.stat) return PROOF[name].stat;
  const w = WEIGHT[name];
  if (w) return `${name} lost ${w.kg}${w.over ? ` in ${w.over}` : ""} and has kept it off for ${w.kept}.`;
  return PROOF[name]?.stat;
}

function ProofText({ name, role, proof }: { name: string; role: string; proof?: Proof }) {
  const p = proof ?? PROOF[name];
  // A card that leads with the result doesn't repeat it in the small line underneath.
  const stat = p.hook ? undefined : proof ? proof.stat : statLine(name);
  return (
    <>
      <div className="stars">{STARS}</div>
      {p.hook ? (
        <>
          <div className="p-head">{p.hook}</div>
          <div className="p-quote">{p.said === false ? p.headline : <>&ldquo;{p.headline}&rdquo;</>}</div>
        </>
      ) : (
        <div className="p-head">{p.said === false ? p.headline : <>&ldquo;{p.headline}&rdquo;</>}</div>
      )}
      <div className="s-name">{name}</div>
      <div className="s-role">{role}</div>
      <p className="p-change">
        {p.before && <><b>Before:</b> {p.before}. </>}
        <b>Now:</b> {p.now}.
      </p>
      {stat && <div className="p-stat">{stat}</div>}
    </>
  );
}

function StagedCard({ r, stages }: { r: Result; stages: Stage[] }) {
  const live = stages.filter((st) => st.yt);
  const [i, setI] = useState(live.length - 1);
  const [flip, setFlip] = useState(0);
  const st = live[i];
  const pick = (n: number) => { if (n !== i) { setI(n); setFlip((f) => f + 1); } };
  return (
    <article className="slide slide-staged">
      <div className="slide-vid">
        <div className={flip ? "stage-flip" : ""} key={`v${flip}`}>
          <YouTubeVideo id={st.yt} label={`${r.name}, ${st.label}`} poster={st.poster} className={r.crop ? "crop" : ""} />
        </div>
      </div>
      <div className="slide-body">
        {live.length > 1 && (
          <div className="stage-tabs" role="tablist" aria-label={`${r.name}: results over time`}>
            {live.map((x, n) => (
              <button key={x.label} type="button" role="tab" aria-selected={n === i}
                className={n === i ? "on" : ""} onClick={() => pick(n)}>{x.label}</button>
            ))}
          </div>
        )}
        <div className={flip ? "stage-flip" : ""} key={`t${flip}`}>
          <ProofText name={r.name} role={r.role} proof={st.proof} />
        </div>
      </div>
    </article>
  );
}

const RESULTS: Result[] = [
  { yt: "wb5fTmqJwTc", crop: true, name: "Mark Topley", role: "Leadership and team performance coach · 25 years in dentistry" },
  { yt: "Kdr9WxchvQQ", crop: true, name: "Dr Jassar El Jabouri", role: "DWSI Endodontics · tech founder · former dental group owner" },
  { yt: "f5R6BKbbqfE", name: "Lash Saranna", role: "Co-Founder & CEO, EZOO" },
  { yt: "-JVQBhDAFr4", name: "Matt Hadman", role: "Head of Dental Groups, Patient Plan Direct" },
  { yt: "OSPaqdj69lQ", crop: true, name: "Dr Sanchia Jauch", role: "Dental practice owner · past President, Namibia Dental Association",
    stages: [
      { label: "3 months", yt: "OSPaqdj69lQ", proof: {
        hook: "Energy left for home, three months in.",
        headline: "Your recovery should always be equal or greater than the stress.",
        before: "A dentist, a practice owner, four kids and no energy left, and it was affecting her work and her family",
        now: "The mental capacity for bigger work, energy left when she gets home, and still the energy to train" } },
      { label: "9 months", yt: SANCHIA_9M_YT, poster: "/images/sanchia-9-months.jpg", proof: {
        hook: "More energy, more clarity and happier, nine months in.",
        headline: "Clarity has been the biggest thing for me.",
        before: "Overtraining, under eating and working through the day without eating",
        now: "More energy, more clarity and happier, with back to back endodontics no longer a slog",
        stat: "Nine months in, through knee rehab, relocating and restructuring the business." } },
    ] },
  { yt: "nV757-4Yv4I", name: "Ian Tilley", role: "Operations Manager, NG Bailey Midlands" },
  { yt: "PjwqI1F6nYI", name: "Dr Darren Hill", role: "General dentist, Dublin" },
  { yt: "Afn8-jEouPU", name: "Mark Harris", role: "Serial business owner · IT, telecoms and property" },
  { yt: "4xQdEkM94So", name: "Vish", role: "Dentist", simple: "What Vish had to say." },
  { yt: "lPlCKBasfY8", name: "Rob Allen-Pugh", role: "Senior Manager, Nova Solar Renewables" },
  { yt: "7_PoGD311NU", name: "Kieran Kearns", role: "Senior Bid Manager, Frankham Group" },
  { yt: "_W7cLmdH9Bc", name: "Andrew Thompson", role: "Head of UK Water, Fingleton White" },
  { yt: "ibksayDfSnI", name: "Steve Want", role: "Creative Brand Designer & Communication Lead, PET-Xi Training" },
  { yt: "BtVuz8cgAT4", name: "Robbie Newton", role: "Owner, plumbing & heating business · £2M turnover" },
  { yt: "zH-Qv4Gn1cg", name: "Ben Rutter", role: "Owner, Digital Prosthetics" },
  { yt: "Nf2o47qEWso", name: "Commercial Director", role: "Name withheld by request · three months in" },
  { yt: "yoKPbAjhfIo", name: "Jaz", role: "Property business owner" },
  { yt: "3whz4Qp8f4k", name: "Jacob", role: "Journalist, financial publication, London" },
  { yt: "SnHWAj-YH-M", name: "Lukman", role: "Dentist" },
];

const QUOTES: Quote[] = [
  { photo: "/images/vish-before-after.webp", wide: true, name: "Vish", role: "Dentist" },
  { photo: "/images/rob-allen-pugh.webp", name: "Rob Allen-Pugh", role: "Senior Manager, Nova Solar Renewables" },
  { photo: "/images/headshot-sanchia.webp", name: "Dr Sanchia Jauch", role: "Dental practice owner, mum of four" },
  { photo: "/images/ian-tilley.webp", name: "Ian Tilley", role: "Operations Manager, NG Bailey Midlands" },
  { photo: "/images/lash-saranna.webp", fit: "contain", name: "Lash Saranna", role: "Co-Founder & CEO, EZOO" },
  { photo: "/images/headshot-darren.webp", name: "Dr Darren Hill", role: "General dentist, Dublin" },
  { photo: "/images/headshot-matt-hadman.webp", name: "Matt Hadman", role: "Head of Dental Groups, Patient Plan Direct" },
  { photo: "/Testimonial pictures/Kieran-35kg.png", wide: true, name: "Kieran Kearns", role: "Senior Bid Manager, Frankham Group" },
  { photo: "/images/reece.webp", wide: true, name: "Reece", role: "Maxillofacial dentist" },
  { photo: "/images/andrew-thompson.webp", photoClass: "qc-andrew", name: "Andrew Thompson", role: "Head of UK Water, Fingleton White" },
  { photo: "/images/ben-rutter.webp", name: "Ben Rutter", role: "Owner, Digital Prosthetics" },
  { photo: "/images/steve-want.webp", name: "Steve Want", role: "Creative Brand Designer, PET-Xi Training" },
  { photo: "/images/sam-sneyd.webp", photoClass: "qc-sam", name: "Sam Sneyd", role: "Business owner, Bentley Independent Financial Advisors" },
  { photo: "/images/jaz.webp", wide: true, photoClass: "qc-jaz", name: "Jaz", role: "Property business owner" },
  { photo: "/images/jacob.webp", name: "Jacob", role: "Journalist, financial publication, London" },
  { photo: "/images/mani-konkon.webp", name: "Mani Konkon", role: "Finance Director" },
  { photo: "/images/sana-ali.webp", name: "Sana Ali", role: "Consultant Paediatric Radiologist" },
  { photo: "", name: "Commercial Director", role: "Name withheld by request" },
  { photo: "/images/lukman.webp", name: "Lukman", role: "Dentist" },
];

// One slider: every video first, then the photo cards. Vish's photo stays just
// ahead of his video, which only says "What Vish had to say." because the photo
// card carries his story.
// Data comes from RESULTS / QUOTES above.
const CARD_ORDER: ["video" | "photo", string][] = [
  // Order for impact (17 Dec 2026): open with dental leaders and the biggest
  // results, alternate dentists and business owners, weight results first and
  // performance results between them, photo cards last.
  ["video", "Mark Topley"],
  ["video", "Matt Hadman"],
  ["video", "Dr Sanchia Jauch"],
  ["photo", "Vish"],
  ["video", "Vish"],
  ["video", "Dr Jassar El Jabouri"],
  ["video", "Mark Harris"],
  ["video", "Kieran Kearns"],
  ["video", "Steve Want"],
  ["video", "Robbie Newton"],
  ["video", "Ian Tilley"],
  ["video", "Dr Darren Hill"],
  ["video", "Lash Saranna"],
  ["video", "Rob Allen-Pugh"],
  ["video", "Lukman"],
  ["video", "Andrew Thompson"],
  ["video", "Commercial Director"],
  ["video", "Jacob"],
  ["video", "Ben Rutter"],
  // Photo cards
  ["photo", "Jaz"],
  ["photo", "Reece"],
  ["photo", "Sam Sneyd"],
  ["photo", "Mani Konkon"],
  ["photo", "Sana Ali"],
];

type Card = { kind: "video"; r: Result } | { kind: "photo"; q: Quote };

const CARDS: Card[] = CARD_ORDER.map(([kind, name]): Card => {
  if (kind === "video") {
    const r = RESULTS.find((x) => x.name === name);
    if (!r) throw new Error(`No video testimonial for ${name}`);
    return { kind, r };
  }
  const q = QUOTES.find((x) => x.name === name);
  if (!q) throw new Error(`No photo testimonial for ${name}`);
  return { kind, q };
});


// ─── REVEAL ──────────────────────────────────────────────────────────────────

function Reveal({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            io.disconnect();
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -60px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`reveal-el ${visible ? "reveal-in" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

// ─── ICONS ───────────────────────────────────────────────────────────────────

function ChevLeft() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}
function ChevRight() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

// ─── YOUTUBE VIDEO (thumbnail → inline iframe on click) ──────────────────────

function YouTubeVideo({ id, label, className = "", autoplayOnDesktop = false, poster }: {
  id: string;
  label: string;
  className?: string;
  autoplayOnDesktop?: boolean;
  poster?: string;
}) {
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [imgSrc, setImgSrc] = useState(poster ?? `https://img.youtube.com/vi/${id}/maxresdefault.jpg`);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!autoplayOnDesktop) return;
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(min-width: 1000px) and (hover: hover)").matches) return;
    const el = btnRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setMuted(true);
            setPlaying(true);
            io.disconnect();
          }
        }
      },
      { threshold: 0.5 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [autoplayOnDesktop]);

  if (playing) {
    const params = new URLSearchParams({
      autoplay: "1",
      rel: "0",
      ...(muted ? { mute: "1", playsinline: "1", loop: "1", playlist: id, controls: "1", modestbranding: "1" } : {}),
    });
    return (
      <iframe
        className={`emb ${className}`}
        src={`https://www.youtube.com/embed/${id}?${params.toString()}`}
        title={label}
        allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
      />
    );
  }

  return (
    <button
      ref={btnRef}
      type="button"
      className={`vid ${className}`}
      onClick={() => setPlaying(true)}
      aria-label={`Play: ${label}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imgSrc}
        alt={label}
        onError={() => setImgSrc(`https://img.youtube.com/vi/${id}/hqdefault.jpg`)}
        loading="lazy"
      />
      <span className="play"><i /></span>
    </button>
  );
}

// ─── SLIDER ──────────────────────────────────────────────────────────────────

function Slider({
  count,
  trackClassName = "",
  children,
}: {
  count: number;
  trackClassName?: string;
  children: React.ReactNode;
}) {
  // Endless loop: the cards are rendered three times and the visitor starts on the
  // middle copy. When scrolling settles outside it, we jump by exactly one copy's
  // width, which lands on the identical card, so the strip never reaches an end.
  const trackRef = useRef<HTMLDivElement>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pages, setPages] = useState(1);
  const [activePage, setActivePage] = useState(0);

  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return { step: 340, perView: 1, loop: 0 };
    const first = track.querySelector<HTMLElement>(".slide");
    const gap = parseFloat(getComputedStyle(track).columnGap) || 22;
    const step = first ? first.getBoundingClientRect().width + gap : 340;
    const perView = Math.max(1, Math.round(track.clientWidth / step));
    const loop = (track.scrollWidth + gap) / 3;
    return { step, perView, loop };
  }, []);

  const jumpTo = (left: number) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollTo({ left, behavior: "instant" });
  };

  const recompute = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const { step, perView, loop } = measure();
    // Count only slides actually shown (desktop-only cards are hidden on small screens)
    const shown = Array.from(track.children).filter((el) => (el as HTMLElement).offsetWidth > 0).length / 3 || count;
    const p = Math.max(1, Math.ceil(shown / perView));
    setPages(p);
    const into = (((track.scrollLeft - loop) % loop) + loop) % loop;
    setActivePage(Math.min(Math.round(into / (perView * step)), p - 1));
  }, [count, measure]);

  const settle = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    // Leave a playing video where it is rather than jumping it off screen
    if (track.querySelector("iframe")) return;
    const { loop } = measure();
    if (track.scrollLeft < loop - 4) jumpTo(track.scrollLeft + loop);
    else if (track.scrollLeft >= 2 * loop - 4) jumpTo(track.scrollLeft - loop);
  }, [measure]);

  const onScroll = () => {
    recompute();
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(settle, 140);
  };

  useLayoutEffect(() => {
    jumpTo(measure().loop);
    recompute();
  }, [measure, recompute]);

  useEffect(() => {
    const onResize = () => {
      jumpTo(measure().loop);
      recompute();
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (settleTimer.current) clearTimeout(settleTimer.current);
    };
  }, [measure, recompute]);

  const scrollByViews = (dir: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const { step, perView } = measure();
    track.scrollBy({ left: dir * perView * step });
  };

  const goToPage = (i: number) => {
    const track = trackRef.current;
    if (!track) return;
    const { step, perView, loop } = measure();
    track.scrollTo({ left: loop + i * perView * step });
  };

  const copy = (tag: string, hidden: boolean) =>
    Children.map(children, (child) =>
      isValidElement(child)
        ? cloneElement(child as React.ReactElement<{ "aria-hidden"?: boolean }>, {
            key: `${tag}-${child.key}`,
            ...(hidden ? { "aria-hidden": true } : {}),
          })
        : child
    );

  return (
    <>
      <div className="slider-bar">
        <div className="hint hint-mobile">Swipe to see more →</div>
        <div className="hint hint-desktop">Click to see more →</div>
        <div className="arrows">
          <button
            type="button"
            className="arw"
            onClick={() => scrollByViews(-1)}
            aria-label="Previous"
          >
            <ChevLeft />
          </button>
          <button
            type="button"
            className="arw"
            onClick={() => scrollByViews(1)}
            aria-label="Next"
          >
            <ChevRight />
          </button>
        </div>
      </div>
      <div className="slider-frame">
        <button
          type="button"
          className="arw arw-side arw-left"
          onClick={() => scrollByViews(-1)}
          aria-label="Previous"
        >
          <ChevLeft />
        </button>
        <div
          ref={trackRef}
          className={`track ${trackClassName}`}
          onScroll={onScroll}
        >
          {copy("before", true)}
          {copy("main", false)}
          {copy("after", true)}
        </div>
        <button
          type="button"
          className="arw arw-side arw-right"
          onClick={() => scrollByViews(1)}
          aria-label="Next"
        >
          <ChevRight />
        </button>
      </div>
      <div className="dots">
        {Array.from({ length: pages }).map((_, i) => (
          <button
            key={i}
            type="button"
            className={`dot ${i === activePage ? "on" : ""}`}
            onClick={() => goToPage(i)}
            aria-label={`Go to slide ${i + 1}`}
          />
        ))}
      </div>
    </>
  );
}

// ─── NAVBAR ──────────────────────────────────────────────────────────────────

function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const close = () => setOpen(false);

  // The open drawer locks page scroll, so a plain anchor jump goes nowhere on
  // phones. Unlock first, then scroll to the section.
  const go = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const hash = e.currentTarget.getAttribute("href");
    const target = hash ? document.querySelector(hash) : null;
    if (!target) return;
    e.preventDefault();
    document.body.style.overflow = "";
    setOpen(false);
    history.replaceState(null, "", hash);
    setTimeout(() => target.scrollIntoView({ behavior: "smooth" }), 0);
  };

  return (
    <>
      <nav className={`site-nav ${scrolled ? "scrolled" : ""}`} aria-label="Primary">
        <div className="nav-in">
          <a className="logo" href="#top">
            George Vernon<span>Performance Coach</span>
          </a>
          <div className="nav-links">
            <a href="#top">Results</a>
            <a href="#about">About George</a>
            <a href="#coaching">The Programme</a>
            <a href="#corporate">Business Performance</a>
            <a href="#faq">FAQs</a>
            <a className="nav-cta" href={AUDIT_URL} target="_blank" rel="noopener noreferrer">Dental Performance Audit</a>
            <a className="nav-cta nav-cta-navy" href={CALENDLY_URL} target="_blank" rel="noopener noreferrer">Book a call</a>
          </div>
          <button
            type="button"
            className="burger"
            aria-label="Menu"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <span /><span /><span />
          </button>
        </div>
      </nav>
      <div className={`drawer ${open ? "open" : ""}`}>
        <a href="#top" onClick={go}>Results</a>
        <a href="#about" onClick={go}>About George</a>
        <a href="#coaching" onClick={go}>The Programme</a>
        <a href="#corporate" onClick={go}>Business Performance Programmes</a>
        <a href="#faq" onClick={go}>FAQs</a>
        <a href={CALENDLY_URL} target="_blank" rel="noopener noreferrer" onClick={close}>Book a call</a>
        <a className="btn" href={AUDIT_URL} target="_blank" rel="noopener noreferrer" onClick={close}>
          Dental Performance Audit
        </a>
      </div>
    </>
  );
}

// ─── FOOTER + POLICY MODAL ───────────────────────────────────────────────────

function PolicyModal({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return createPortal(
    <div className="policy-scrim" onClick={onClose}>
      <div className="policy-card" onClick={(e) => e.stopPropagation()}>
        <div className="accent" />
        <div className="policy-body">
          <button className="policy-close" onClick={onClose} aria-label="Close">✕</button>
          <h2>Fulfillment, Refund &amp; Cancellation Policy</h2>
          <p className="kicker">GV Coaching Ltd</p>
          <p>At GV Coaching Ltd, we strive to deliver the highest quality service and a seamless customer experience. Please review our policies below before making a purchase.</p>

          <h3>Fulfilment Policy</h3>
          <ul>
            <li>All digital products and services are delivered promptly via email or through our secure online platforms.</li>
            <li>For coaching programmes, access details and scheduling information will be provided within 24 hours of purchase.</li>
          </ul>

          <h3>Refund Policy</h3>
          <ul>
            <li>Refunds are only available for coaching programmes within the first 14 days after purchase.</li>
            <li>For exceptional circumstances, refund requests will be reviewed on a case-by-case basis.</li>
          </ul>

          <h3>Cancellation Policy</h3>
          <ul>
            <li>Coaching programme subscriptions can be cancelled after the initial agreement period with 30 days&apos; notice. You will retain access until the end of your current billing cycle.</li>
            <li>To cancel, contact <a href="mailto:george@gvcoaching.co.uk">george@gvcoaching.co.uk</a> at least 30 days before your next billing date.</li>
          </ul>

          <p>For further assistance contact <a href="mailto:george@gvcoaching.co.uk">george@gvcoaching.co.uk</a>.</p>
        </div>
      </div>
    </div>,
    document.body
  );
}

function Footer() {
  const [policyOpen, setPolicyOpen] = useState(false);
  return (
    <>
      <footer className="site-footer">
        <div className="wrap foot">
          <div>© 2026 GV Coaching Ltd · George Vernon, performance coach for dentists and business leaders</div>
          <div>
            <a href="mailto:george@gvcoaching.co.uk">george@gvcoaching.co.uk</a>
            {" · "}
            <button type="button" onClick={() => setPolicyOpen(true)}>Refund &amp; Cancellation Policy</button>
            {" · "}
            <a href="/privacy">Privacy Policy</a>
          </div>
        </div>
      </footer>
      {policyOpen && <PolicyModal onClose={() => setPolicyOpen(false)} />}
    </>
  );
}

// ─── PAGE ────────────────────────────────────────────────────────────────────

export default function Page() {
  return (
    <>
      <Navbar />

      {/* HERO */}
      <header className="hero" id="top">
        <div className="wrap-wide">
          <div className="hero-grid">
            <div className="hero-txt">
              <div className="hero-eye"><span className="goldbar" /><span className="eyebrow">George Vernon</span></div>
              <h1>
                Performance coach for <span className="gold">dentists and business leaders.</span>
              </h1>
              <p className="sub">Building the long-term habits that drive your performance.</p>
            </div>
            <figure className="hero-vid">
              <div className="hero-frame">
                <YouTubeVideo id="VELuysAT1E0" label="What changed: dentists and business leaders in their own words" poster="/images/reel-what-changed.webp" />
              </div>
              <figcaption>What changed, in their own words</figcaption>
            </figure>
          </div>
        </div>
      </header>

      <main>

        {/* RESULTS */}
        <section className="grey" id="results">
          <Reveal className="wrap-wide">
            <div className="center sec-head">
              <div className="eyecenter"><span className="goldbar" /><span className="eyebrow">Results</span><span className="goldbar" /></div>
              <h2>What changes <span className="gold">at work and at home.</span></h2>
            </div>
            <Slider count={CARDS.length}>
              {CARDS.map((c) => {
                if (c.kind === "video") {
                  const r = c.r;
                  if (r.stages) return <StagedCard key={r.yt} r={r} stages={r.stages} />;
                  return (
                    <article className="slide" key={r.yt}>
                      <div className="slide-vid">
                        <YouTubeVideo id={r.yt} label={r.name} className={r.crop ? "crop" : ""} />
                      </div>
                      <div className="slide-body">
                        {r.simple ? (
                          <>
                            <div className="stars">{STARS}</div>
                            <div className="p-head">{r.simple}</div>
                            <div className="s-name">{r.name}</div>
                            <div className="s-role">{r.role}</div>
                          </>
                        ) : (
                          <ProofText name={r.name} role={r.role} />
                        )}
                      </div>
                    </article>
                  );
                }
                const q = c.q;
                return (
                  <article className={`slide slide-q${q.photo ? "" : " slide-nopic"}${q.desktopOnly ? " slide-desktop-only" : ""}${q.wide ? " slide-wide" : ""}${q.slideClass ? " " + q.slideClass : ""}`} key={q.name}>
                    {q.photo && (
                      <div className="qc-media">
                        <div className={`qc-photo${q.wide ? " qc-photo-wide" : ""}${q.photoClass ? " " + q.photoClass : ""}`}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={encodeURI(q.photo)}
                            alt={q.name}
                            style={{
                              ...(q.fit ? { objectFit: q.fit } : {}),
                              ...(q.pos ? { objectPosition: q.pos } : {}),
                            }}
                          />
                        </div>
                      </div>
                    )}
                    <div className="qc-right">
                      <ProofText name={q.name} role={q.role} />
                    </div>
                  </article>
                );
              })}
            </Slider>
          </Reveal>
        </section>

        {/* ABOUT */}
        <section id="about">
          <Reveal className="wrap-wide">
            <div className="center sec-head">
              <div className="eyecenter"><span className="goldbar" /><span className="eyebrow">About George</span><span className="goldbar" /></div>
              <h2>The health and <span className="gold">performance expert.</span></h2>
            </div>

            <div className="about-split">
            <div className="about-portrait">
              <div className="accent" />
              <div className="about-portrait-img">
                <Image src="/about/speaking-dental-showcase.webp" alt="George Vernon speaking in the Business Theatre at Dental Showcase, ExCeL London" width={2000} height={1675} quality={90} sizes="(min-width: 1000px) 480px, 95vw" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center" }} />
              </div>
              <div className="about-caption">
                <b>George Vernon</b>
                <span>Speaking in the Business Theatre at Dental Showcase, ExCeL London</span>
              </div>
            </div>

            <div className="about-centered">
              <div className="about-cred">
                <span className="eyebrow">The Principals Club</span>
                <p>Health expert for The Principals Club for Dental Practice Owners in the UK.</p>
              </div>
              <p>George coaches one to one, and speaks on health and performance to dental practice owners and organisations across the UK.</p>
              <p>His work builds on 15 years in health and high performance: 33 fights as an elite amateur boxer, a degree in Sports and Exercise Science, a Master&apos;s degree in Strength and Conditioning, and years coaching everyone from general health and wellness clients to elite athletes. Today he works only with dentists and business leaders who want the energy to perform at their best in business, and the wellbeing to enjoy a healthy life outside it.</p>
            </div>
            </div>

            {/* On stage */}
            <div className="grp grp-3">
              <div className="accent" />
              <div className="grp-imgs">
                <div><Image quality={90} src="/about/speaking-stage.webp" alt="George Vernon speaking on stage" width={2000} height={1125} sizes="(min-width: 720px) 45vw, 130vw" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center" }} /></div>
                <div><Image quality={90} src="/about/speaking-room.webp" alt="George Vernon presenting to a full room" width={2000} height={1125} sizes="(min-width: 720px) 45vw, 130vw" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center" }} /></div>
                <div><Image quality={90} src="/about/speaking-audience.webp" alt="The audience at one of George Vernon's talks" width={2000} height={1125} sizes="(min-width: 720px) 45vw, 130vw" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center" }} /></div>
              </div>
              <div className="about-caption">
                <b>On Stage</b>
                <span>Talks and workshops for dental teams and organisations across the UK</span>
              </div>
            </div>

            {/* The Principals Club: Ambassadors Day talk, then the experts graphics (square, shown whole) */}
            <div className="grp grp-pc">
              <div className="accent" />
              <div className="grp-imgs">
                <div className="grp-lead"><Image src="/about/principals-ambassadors-screen.webp" alt="The Principals Club Ambassadors Day, 27 February 2026" width={2000} height={1333} sizes="(min-width: 1000px) 900px, 95vw" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 45%" }} /></div>
                <div className="pc-tall"><Image src="/about/principals-ambassadors-talk.webp" alt="George Vernon speaking at The Principals Club Ambassadors Day" width={1333} height={2000} sizes="(min-width: 720px) 24vw, 48vw" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 30%" }} /></div>
                <div className="pc-tall"><Image src="/about/principals-ambassadors-audience-2.webp" alt="Dental practice owners listening to George Vernon at The Principals Club Ambassadors Day" width={1333} height={2000} sizes="(min-width: 720px) 24vw, 48vw" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 45%" }} /></div>
                <div className="pc-tall"><Image src="/about/principals-ambassadors-audience-1.webp" alt="Dental practice owners listening to George Vernon at The Principals Club Ambassadors Day" width={1333} height={2000} sizes="(min-width: 720px) 24vw, 48vw" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 35%" }} /></div>
                <div className="pc-tall"><Image src="/about/principals-ambassadors-audience-3.webp" alt="Dental practice owners listening to George Vernon at The Principals Club Ambassadors Day" width={1333} height={2000} sizes="(min-width: 720px) 24vw, 48vw" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 40%" }} /></div>
                <div className="pc-sq"><Image src="/about/principals-club-1.webp" alt="The Principals Club Meet The Experts: Shaz Memon, George Vernon, Justin Leigh, Raj Rattan, Rahul Doshi and Andy Acton" width={1200} height={1200} sizes="(min-width: 720px) 45vw, 90vw" style={{ width: "100%", height: "100%", objectFit: "contain" }} /></div>
                <div className="pc-sq"><Image src="/about/principals-club-2.webp" alt="The Principals Club experts: Philip Molden, Sarah Buxton, Nigel Risner, David Brewer, Adam Brookbanks and David Claridge" width={1200} height={1200} sizes="(min-width: 720px) 45vw, 90vw" style={{ width: "100%", height: "100%", objectFit: "contain" }} /></div>
              </div>
              <div className="about-caption">
                <b>The Principals Club</b>
                <span>George is the health expert for The Principals Club, and has spoken at several of their live events for dental practice owners</span>
              </div>
            </div>

            {/* Coaching athletes: the gym talk leads, shown uncropped */}
            <div className="grp grp-feature">
              <div className="accent" />
              <div className="grp-imgs">
                <div className="grp-lead grp-lead-43"><Image src="/about/coaching-athletes-3.webp" alt="George Vernon speaking to boxers in the ring at a boxing gym" width={1600} height={1200} sizes="(min-width: 1000px) 900px, 95vw" style={{ width: "100%", height: "100%", objectFit: "contain", objectPosition: "center" }} /></div>
                <div><Image src="/about/coaching-athletes-1.webp" alt="George Vernon with boxers he coaches at a championship" width={1440} height={1440} sizes="(min-width: 720px) 45vw, 90vw" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center top" }} /></div>
                <div><Image src="/about/coaching-athletes-2.webp" alt="George Vernon with a boxer he coaches after a fight" width={1200} height={1500} sizes="(min-width: 720px) 45vw, 90vw" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 10%" }} /></div>
              </div>
              <div className="about-caption">
                <b>The Athletes</b>
                <span>Coaching elite athletes and professional boxers</span>
              </div>
            </div>

            <div className="btns" style={{ justifyContent: "center", marginTop: 26 }}>
              <a className="btn navy" href={CALENDLY_URL} target="_blank" rel="noopener noreferrer">Book a call</a>
            </div>
          </Reveal>
        </section>

        {/* HOW IT WORKS */}
        <section className="grey" id="coaching">
          <Reveal className="wrap-wide">
            <div className="center sec-head">
              <div className="eyecenter"><span className="goldbar" /><span className="eyebrow">How it works</span><span className="goldbar" /></div>
              <h2>The system I install <span className="gold">underneath your performance.</span></h2>
            </div>
            <div className="five">
              <div className="f f-lead">
                <div className="f-n">01</div>
                <h3>Psychology</h3>
                <p className="f-lead-line">We start at the level of thought and feeling. That&apos;s why the results last when every other approach has failed.</p>
                <p>Identity, beliefs, and why the start date keeps moving when the only setting is zero or a hundred. Nothing changes long term without getting this right.</p>
              </div>
              <div className="f"><div className="f-n">02</div><h3>Stress &amp; recovery</h3><p>Recovery must be equal to or greater than stress, and it has to be managed deliberately.</p></div>
              <div className="f"><div className="f-n">03</div><h3>Nutrition</h3><p>Evidence-based and simple. Eating more than you intend is a system gap, not a willpower gap.</p></div>
              <div className="f"><div className="f-n">04</div><h3>Physical health</h3><p>Built on training you enjoy and that gives you energy, not something you have to endure.</p></div>
              <div className="f"><div className="f-n">05</div><h3>Building long-term habits</h3><p>What gets measured gets managed. Your data shows what is working, and the science of habit building turns it into what you do without thinking, so everything sticks.</p></div>
            </div>
            <p className="sub five-foot">Long-term behaviour change, not another health kick. Losing weight and keeping it off is what happens when the foundations are right.</p>
          </Reveal>
        </section>

        {/* COACHING */}
        <section>
          <Reveal className="wrap-wide">
            <div className="center sec-head">
              <div className="eyecenter"><span className="goldbar" /><span className="eyebrow">One-to-one coaching</span><span className="goldbar" /></div>
              <h2>What installing it <span className="gold">actually looks like.</span></h2>
              <p className="sub" style={{ marginTop: 14 }}>Built around your time, and it takes less of it than your last attempt on your own. Coaching to get the result, the app so it happens every day without willpower, and the education so you keep it when the coaching ends.</p>
            </div>
            <div className="cad">
              <div className="c"><h3>Every week</h3><p>A one-to-one call with me. The plan changes when your week changes, so a chaotic week does not end the programme.</p></div>
              <div className="c"><h3>Every month</h3><p>An in-person session where geography allows, or a deeper review call where it does not.</p></div>
              <div className="c"><h3>Every day</h3><p>The whole plan sits in the app, with George AI there between calls. Nothing to plan, nothing to work out.</p></div>
            </div>
            <div className="shots">
              {[
                { src: "/images/app-daily-plan.webp", alt: "Daily plan and habit tracking", title: "Your day, planned", caption: "The day's actions in one list, ticked off as you go.", w: 590, h: 930 },
                { src: "/images/app-training.webp", alt: "Personalised training with video guidance", title: "Training for your week", caption: "Every session written for you, with a video for each movement.", w: 590, h: 932 },
                { src: "/images/ai-meal-photo.webp", alt: "A photo of a noodle dish sent to George AI, with the food analysis it returned", title: "Photo your food", caption: "Send a photo and it is analysed and logged. Nothing to type.", w: 590, h: 931 },
                { src: "/images/ai-ask-anything.webp", alt: "A client asking George AI a question, with its detailed answer", title: "Ask George AI", caption: "A question about your plan, your food or your training, answered straight away.", w: 590, h: 931 },
              ].map((s) => (
                <div className="shot" key={s.src}>
                  <div className="shot-img">
                    <Image src={s.src} alt={s.alt} width={s.w} height={s.h} sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 90vw" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }} />
                  </div>
                  <b>{s.title}</b>
                  <p>{s.caption}</p>
                </div>
              ))}
            </div>
            <div className="eyebrow" style={{ marginBottom: 8 }}>What is included</div>
            <div className="inc">
              <div>Weekly one-to-one coaching calls</div>
              <div>In-person sessions where geography allows</div>
              <div>Training and nutrition built around your week, nothing off limits</div>
              <div>Psychology work, so none of it depends on motivation</div>
              <div>George AI in the app, between calls</div>
              <div>The full education course, so you keep the result</div>
            </div>
            <div className="btns" style={{ justifyContent: "center" }}>
              <a className="btn navy" href={CALENDLY_URL} target="_blank" rel="noopener noreferrer">Book a call</a>
            </div>
          </Reveal>
        </section>

        {/* GUARANTEE */}
        <section className="grey">
          <Reveal className="wrap">
            <div className="guar">
              <div className="eyecenter"><span className="goldbar" /><span className="eyebrow">The guarantee</span><span className="goldbar" /></div>
              <h2>The risk sits <span className="gold">with me.</span></h2>
              <div className="two">
                <div>
                  <b>Two weeks to change your mind</b>
                  <p>If you start and decide within the first two weeks that it is not for you, tell me and I refund you in full. No conditions, and no conversation needed.</p>
                </div>
                <div>
                  <b>Results, or I keep going for free</b>
                  <p>We set your targets together on day one. If you have not achieved them after three months, I keep working with you at no further cost until you do.</p>
                </div>
              </div>
            </div>
          </Reveal>
        </section>

        {/* FAQ */}
        <section id="faq">
          <Reveal className="wrap">
            <div className="center sec-head">
              <div className="eyecenter"><span className="goldbar" /><span className="eyebrow">Before you book</span><span className="goldbar" /></div>
              <h2>The questions <span className="gold">everyone asks first.</span></h2>
            </div>
            <div className="faq">
              <details>
                <summary>Are you a personal trainer or an online fitness coach?</summary>
                <p>No. A personal trainer works on your body for an hour. My work sits underneath: how you think, how you recover and how you behave with your health, so the level of performance you want becomes your new default. I know the difference well: I used to run an education company that trained and qualified new personal trainers.</p>
              </details>
              <details>
                <summary>How much of my time does this take each week?</summary>
                <p>One call with me each week. That is where the real work happens: what the week threw at you, where the stress went, and what changes next. Everything else fits into the day you already have, and the app takes the planning and admin off you. Most clients tell me it takes less time than their last attempt on their own.</p>
              </details>
              <details>
                <summary>I&apos;m already exhausted. Won&apos;t this just add more to my plate?</summary>
                <p>No. If you are exhausted, the first job is not to add more, it is to recover. Burnout is stress outweighing recovery for too long, so we start by bringing recovery back up and taking out what is costing you energy. Harder training and stricter food are not where we begin. The aim is the minimum that works, not the most you can survive.</p>
              </details>
              <details>
                <summary>I travel a lot and eat out constantly. Does it still work?</summary>
                <p>Yes. Travel, long clinical days and client dinners are where most plans fall apart, so they are what we plan for. We work on the decisions you make under pressure, not a meal plan you abandon by Wednesday. Nothing is off limits, and when your week changes, the plan changes with it.</p>
              </details>
              <details>
                <summary>I have tried coaches and plans before. Why would this be different?</summary>
                <p>Because those ran on discipline, and discipline runs out. This runs on a system: the psychology first, so the start date stops moving; habits built around your week, so the right thing happens without relying on willpower; and the education, so you understand it well enough to keep it once we finish.</p>
                <p>And if it does not work, the guarantee means the risk sits with me, not you.</p>
              </details>
              <details>
                <summary>What does it cost?</summary>
                <p>I do not work with anyone for less than three months, and investment starts from £3,000. Building something that lasts takes longer than three months, but that is the minimum to set it up properly. The exact package depends on the level of support you need, so we go through it on the call once we have worked out whether this is the right fit. There is no pressure on that call, and no pitch in the audit.</p>
              </details>
              <details>
                <summary>What happens on the call?</summary>
                <p>It is 45 minutes. We look at where your health is now, where you want it to be and what has got in the way before. I walk you through the system, we cover the levels of support and what each one costs, and you leave with a clear next step. If this is not the right fit for you, I will tell you.</p>
              </details>
            </div>
          </Reveal>
        </section>

        {/* AUDIT */}
        <section className="grey" id="audit">
          <Reveal className="wrap-wide">
            <div className="center sec-head">
              <div className="eyecenter"><span className="goldbar" /><span className="eyebrow">Free audit</span><span className="goldbar" /></div>
              <h2>Take the Dental Performance Audit. <span className="gold">See where you&apos;re at.</span></h2>
            </div>
            <div className="audit">
              <div className="audit-l">
                <h3>The Dental Performance Audit</h3>
                <p className="sub" style={{ marginTop: 16 }}>
                  How are your energy, your focus and the way you handle pressure holding up right now? Four minutes, twenty-one questions. It scores you across three phases and tells you which one you are actually in, before you commit to anything or speak to anybody.
                </p>
                <div className="btns"><a className="btn" href={AUDIT_URL} target="_blank" rel="noopener noreferrer">Take the Audit</a></div>
                <p className="micro">Free · Takes 4 minutes · No commitment required</p>
              </div>
              <div className="audit-r">
                <span className="eyebrow">What you get</span>
                <ul className="alist">
                  <li>Your phase result: Foundations, Lifestyle Optimisation or Performance</li>
                  <li>What to focus on first, and what to leave alone for now</li>
                  <li><b>A free four-part introduction to the framework, so you can see how it works before you commit</b></li>
                  <li>No call required, and no pitch</li>
                </ul>
              </div>
            </div>
          </Reveal>
        </section>

        {/* FINAL CTA */}
        <section className="dark center">
          <Reveal className="wrap">
            <div className="eyecenter"><span className="goldbar" /><span className="eyebrow">Start here</span><span className="goldbar" /></div>
            <h2>Perform at your best, <span className="gold">and keep doing it.</span></h2>
            <p className="sub" style={{ marginTop: 18 }}>Book a call and we work out together whether this is the right fit. Or take the free audit first and see exactly where you are.</p>
            <div className="btns">
              <a className="btn" href={CALENDLY_URL} target="_blank" rel="noopener noreferrer">Book a call</a>
              <a className="btn out-light" href={AUDIT_URL} target="_blank" rel="noopener noreferrer">Dental Performance Audit</a>
            </div>
            <p className="micro" style={{ color: "rgba(255,255,255,.55)" }}>No pressure on the call · The audit is free and takes 4 minutes</p>
          </Reveal>
        </section>

        {/* CORPORATE */}
        <section id="corporate">
          <Reveal className="wrap center">
            <div className="eyecenter"><span className="goldbar" /><span className="eyebrow">Business performance programmes</span><span className="goldbar" /></div>
            <h2 style={{ marginBottom: 18 }}>Healthier, happier teams. <span className="gold">Better business performance.</span></h2>
            <p className="sub">Evidence-based talks and programmes that help your people improve energy, focus and resilience, and help your business reduce absence, burnout and lost productivity. Delivered for dental practices, groups and organisations across the UK.</p>
            <div className="vwrap" style={{ marginTop: 32 }}>
              <YouTubeVideo id="TQBuOmHEoSw" label="George Vernon speaker reel" />
            </div>
            <div className="inc inc-2x2" style={{ marginTop: 26, textAlign: "left", maxWidth: "680px", marginLeft: "auto", marginRight: "auto" }}>
              <div>Keynotes, 45 to 90 minutes</div>
              <div>Employee workshops</div>
              <div>Ongoing corporate health programmes</div>
              <div>Senior leadership performance coaching</div>
            </div>
            <div className="btns"><a className="btn navy" href={TALK_ENQUIRY_URL}>Enquire About a Talk</a></div>
          </Reveal>
        </section>

      </main>

      <Footer />

      <StickyBar />
    </>
  );
}

// ─── MOBILE STICKY ───────────────────────────────────────────────────────────
// Always visible, so the audit and the call are one tap away wherever they are.

function StickyBar() {
  return (
    <div className="sticky">
      <a className="btn" href={AUDIT_URL} target="_blank" rel="noopener noreferrer">Dental Performance Audit</a>
      <a className="btn out-light" href={CALENDLY_URL} target="_blank" rel="noopener noreferrer">Book a call</a>
    </div>
  );
}
