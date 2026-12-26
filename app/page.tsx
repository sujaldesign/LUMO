"use client";

import { useEffect, useMemo, useState } from "react";
import ChatsPanel from "./components/ChatsPanel";
import ProfilePanel from "./components/ProfilePanel";
import MemoriesPanel from "./components/MemoriesPanel";
import {
  Aperture, ArrowRight, ArrowUpRight, Bell, Bookmark, CalendarDays, Camera,
  Check, Heart, Home, ImagePlus, MessageCircle,
  MoreHorizontal, Plus, Search, Compass, Sparkles, Users, UserRound, WandSparkles, X, Palette
} from "lucide-react";

type ThemeKey = "ember" | "aurora" | "ocean" | "rose" | "lavender" | "sunlit";
const themePresets: { id: ThemeKey; name: string; vibe: string; swatch: string }[] = [
  { id: "ember", name: "Ember", vibe: "Warm · cinematic", swatch: "linear-gradient(135deg,#b98663,#e8d7bc)" },
  { id: "aurora", name: "Aurora", vibe: "Fresh · atmospheric", swatch: "linear-gradient(135deg,#56b6a4,#a8e6cf)" },
  { id: "ocean", name: "Ocean", vibe: "Calm · focused", swatch: "linear-gradient(135deg,#4f8ecb,#a7c8f0)" },
  { id: "rose", name: "Rose", vibe: "Soft · expressive", swatch: "linear-gradient(135deg,#c47b91,#f0c4cf)" },
  { id: "lavender", name: "Lavender", vibe: "Dreamy · creative", swatch: "linear-gradient(135deg,#8f82c9,#c9c0f1)" },
  { id: "sunlit", name: "Sunlit", vibe: "Bright · optimistic", swatch: "linear-gradient(135deg,#c69b4f,#f2d99c)" },
];

type Moment = {
  id: number;
  title: string;
  date: string;
  place: string;
  image: string;
  people: string;
  likes: number;
  mediaType?: "image" | "video";
};

const initialMoments: Moment[] = [
  { id: 1, title: "Golden hour, unplanned", date: "TODAY · 10:42 AM", place: "Pune, India", image: "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=1200&q=85", people: "Shared privately", likes: 8 },
  { id: 2, title: "Somewhere in the city", date: "YESTERDAY", place: "A little walk", image: "https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=1000&q=85", people: "Just you", likes: 12 },
  { id: 3, title: "A table for everyone", date: "DEC 21", place: "Sunday together", image: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1000&q=85", people: "Shared privately", likes: 6 },
];

export default function HomePage() {
  const [active, setActive] = useState("Home");
  const [moments, setMoments] = useState(initialMoments);
  const [liked, setLiked] = useState<number[]>([]);
  const [saved, setSaved] = useState<number[]>([]);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<{ url: string; type: "image" | "video"; name: string } | null>(null);
  const [caption, setCaption] = useState("");
  const [toast, setToast] = useState("");
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [theme, setTheme] = useState<ThemeKey>("ember");
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [themeOpen, setThemeOpen] = useState(false);

  useEffect(() => {
    const requestedView = new URLSearchParams(window.location.search).get("view");
    if (requestedView === "chats") setActive("Chats");
  }, []);

  useEffect(() => {
    try {
      const storedLikes = window.localStorage.getItem("lumo:liked-moments");
      const storedSaves = window.localStorage.getItem("lumo:saved-moments");
      const storedTheme = window.localStorage.getItem("lumo:theme");
      const storedMotion = window.localStorage.getItem("lumo:motion");
      if (storedTheme && themePresets.some((preset) => preset.id === storedTheme)) setTheme(storedTheme as ThemeKey);
      if (storedMotion !== null) setMotionEnabled(storedMotion === "true");
      if (storedLikes) {
        const parsed = JSON.parse(storedLikes) as unknown;
        if (Array.isArray(parsed)) setLiked(parsed.filter((id): id is number => Number.isInteger(id)));
      }
      if (storedSaves) {
        const parsed = JSON.parse(storedSaves) as unknown;
        if (Array.isArray(parsed)) setSaved(parsed.filter((id): id is number => Number.isInteger(id)));
      }
    } catch {
      // Ignore malformed or unavailable browser storage; the page remains usable.
    } finally {
      setPreferencesLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!preferencesLoaded) return;
    try {
      window.localStorage.setItem("lumo:liked-moments", JSON.stringify(liked));
      window.localStorage.setItem("lumo:saved-moments", JSON.stringify(saved));
    } catch {
      // Browser storage can be disabled or full; keep interactions in memory.
    }
  }, [liked, saved, preferencesLoaded]);

  useEffect(() => {
    if (!preferencesLoaded) return;
    try {
      window.localStorage.setItem("lumo:theme", theme);
      window.localStorage.setItem("lumo:motion", String(motionEnabled));
    } catch {
      // Keep the selected appearance for this session if storage is unavailable.
    }
  }, [theme, motionEnabled, preferencesLoaded]);

  useEffect(() => {
    if (!themeOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setThemeOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [themeOpen]);

  useEffect(() => {
    if (!createOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCreateOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [createOpen]);

  const visibleMoments = useMemo(
    () => moments.filter((moment) => `${moment.title} ${moment.place} ${moment.people}`.toLowerCase().includes(query.toLowerCase())),
    [moments, query]
  );

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  }

  function publishMoment() {
    if (!selectedMedia) {
      notify("Capture or choose a photo or video first.");
      return;
    }
    const newMoment: Moment = {
      id: Date.now(),
      title: caption.trim(),
      date: "JUST NOW",
      place: "Your personal journal",
      image: selectedMedia?.url ?? "",
      mediaType: selectedMedia?.type ?? "image",
      people: "Private journal",
      likes: 0,
    };
    setMoments((current) => [newMoment, ...current]);
    setCaption("");
    setSelectedMedia(null);
    setCreateOpen(false);
    setActive("Home");
    notify("Your moment has been added to this preview.");
  }

  return (
    <main className="app-shell" data-theme={theme} data-motion={motionEnabled ? "on" : "off"}>
      <section className="main-area">
        <header className="topbar">
          <a className="header-brand" href="#" onClick={(event) => { event.preventDefault(); setActive("Home"); }}>LUMO</a>
          <div className="breadcrumb"><b>{active.toUpperCase()}</b></div>
          <div className="top-actions">
            <button className="icon-button" aria-label="Search moments" onClick={() => setSearchOpen(!searchOpen)}><Search size={18}/></button>
            <button className={themeOpen ? "icon-button theme-trigger active" : "icon-button theme-trigger"} aria-label="Customize appearance" aria-expanded={themeOpen} onClick={() => setThemeOpen((open) => !open)}><Palette size={18}/></button>
            <button className="icon-button notification" aria-label="Notifications" onClick={() => notify("You're all caught up.")}><Bell size={18}/><i/></button>
            <button className="top-avatar" aria-label="Open profile" onClick={() => setActive("Profile")}>K</button>
          </div>
        </header>

        {themeOpen && <section className="theme-studio" aria-label="Appearance settings">
          <div className="theme-studio-heading">
            <div><span className="eyebrow">MAKE IT YOURS</span><h2>Choose your vibe</h2><p>Your look, saved on this device.</p></div>
            <button type="button" aria-label="Close appearance settings" onClick={() => setThemeOpen(false)}><X size={17}/></button>
          </div>
          <div className="theme-preset-grid">
            {themePresets.map((preset) => <button type="button" key={preset.id} className={theme === preset.id ? "theme-preset selected" : "theme-preset"} aria-pressed={theme === preset.id} onClick={() => setTheme(preset.id)}>
              <span className="theme-swatch" style={{ background: preset.swatch }} />
              <span className="theme-preset-copy"><b>{preset.name}</b><small>{preset.vibe}</small></span>
              {theme === preset.id && <Check size={15}/>}
            </button>)}
          </div>
          <div className="theme-studio-footer">
            <div><b>Moving atmosphere</b><small>Slow animated gradient in the background</small></div>
            <button type="button" role="switch" aria-checked={motionEnabled} className={motionEnabled ? "motion-switch on" : "motion-switch"} onClick={() => setMotionEnabled((enabled) => !enabled)}><span/></button>
          </div>
          <button type="button" className="theme-reset" onClick={() => { setTheme("ember"); setMotionEnabled(true); }}>Reset appearance</button>
        </section>}
        {searchOpen && <div className="search-bar"><Search size={16}/><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a moment, place or note..." /><button onClick={() => { setQuery(""); setSearchOpen(false); }} aria-label="Close search"><X size={16}/></button></div>}

        <div className="content">
          {active === "Home" ? (
            <>
              <section className="welcome-row">
                <div>
                  <div className="eyebrow"><span className="eyebrow-line"/> THURSDAY, DECEMBER 25</div>
                  <h1>A place for your <em>people</em><br/>and your moments.</h1>
                  <p className="intro">The good things don't need a spotlight. Just a place to stay.</p>
                </div>
                <button className="capture-button" onClick={() => { setCreateOpen(true); }}><Camera size={17}/> Capture a moment</button>
              </section>

              <section className="memory-banner">
                <div className="banner-copy">
                  <span className="banner-kicker"><Sparkles size={13}/> A MOMENT TO KEEP</span>
                  <h2>Some days become<br/><em>memories</em> without trying.</h2>
                  <p>Make a little room for the moments in between.</p>
                  <button onClick={() => setActive("Memories")}>Open your memories <ArrowUpRight size={15}/></button>
                </div>
                <div className="banner-image"><div className="image-caption"><span>01 / A COLLECTION</span><b>Golden hours & good company</b></div></div>
                <div className="banner-index">L / 001</div>
              </section>

              <section className="section-heading"><div><span className="eyebrow">THE RECENT CHAPTERS</span><h2>Moments around you</h2></div><span className="moment-count">{visibleMoments.length} MOMENTS</span></section>
              <section className="moments-grid">
                {visibleMoments.map((moment, index) => (
                  <article className={index === 0 ? "moment-card featured" : "moment-card"} key={moment.id}>
                    <div className="moment-photo" style={moment.mediaType === "video" ? undefined : { backgroundImage: `linear-gradient(180deg, transparent 42%, rgba(0,0,0,.68)), url("${moment.image}")` }}>{moment.mediaType === "video" && <video className="moment-video" src={moment.image} controls playsInline /> }
                      <button className="photo-menu" aria-label="Moment options" onClick={() => notify("More moment actions are coming soon.")}><MoreHorizontal size={19}/></button>
                      <button className="save-button" aria-label="Save moment" onClick={() => setSaved((old) => old.includes(moment.id) ? old.filter((id) => id !== moment.id) : [...old, moment.id])}><Bookmark size={15} fill={saved.includes(moment.id) ? "currentColor" : "none"}/></button>
                      <div className="photo-info"><span>{moment.date}</span><h3>{moment.title}</h3><small>{moment.place}</small></div>
                    </div>
                    <div className="moment-footer"><span><Users size={14}/> {moment.people}</span><button className={liked.includes(moment.id) ? "like liked" : "like"} onClick={() => setLiked((old) => old.includes(moment.id) ? old.filter((id) => id !== moment.id) : [...old, moment.id])}><Heart size={16} fill={liked.includes(moment.id) ? "currentColor" : "none"}/><small>{moment.likes + (liked.includes(moment.id) ? 1 : 0)}</small></button></div>
                  </article>
                ))}
                {visibleMoments.length === 0 && <div className="empty-state"><Search size={22}/><h3>No moments found</h3><p>Try another name, place or note.</p></div>}
              </section>

              <section className="bottom-grid">
                <div className="prompt-card"><div className="prompt-icon"><WandSparkles size={18}/></div><div><span className="eyebrow">A SMALL INVITATION</span><h3>What made you smile today?</h3><p>Save it before the day slips away.</p></div><button onClick={() => { setCreateOpen(true); }} aria-label="Create a moment"><Plus size={17}/></button></div>
                <div className="on-this-day"><div><span className="eyebrow">FROM THE ARCHIVE</span><h3>A year ago, today.</h3><p>Your memories are better when revisited.</p><button onClick={() => setActive("Memories")}>Visit the archive <ArrowRight size={13}/></button></div><div className="archive-thumb"><CalendarDays size={22}/><span>DEC 25</span></div></div>
              </section>
            </>
          ) : active === "Chats" ? (
            <ChatsPanel notify={notify} />
          ) : active === "Profile" ? (
            <ProfilePanel notify={notify} />
          ) : active === "Memories" ? (
            <MemoriesPanel notify={notify} />
          ) : (
            <section className="section-placeholder">
              <div className="placeholder-symbol">{active === "Chats" ? <MessageCircle/> : active === "Memories" ? <CalendarDays/> : active === "Explore" ? <Compass/> : <UserRound/>}</div>
              <span className="eyebrow">A NEW CHAPTER</span>
              <h1>{active === "Chats" ? "Closer, even from afar." : active === "Memories" ? "Every moment has a place." : active === "Explore" ? "Find your kind of people." : "Your story, your space."}</h1>
              <p>{active === "Chats" ? "Your conversations, group chats and communities will live here." : active === "Memories" ? "A timeline of the moments you choose to keep. Always yours to revisit." : active === "Explore" ? "Discover shared interests, creative circles and little communities." : "Your personal journal, saved moments and account settings."}</p>
              {active === "Chats" && <button className="capture-button" onClick={() => notify("New chat setup will be connected when messaging is implemented.")}><Plus size={16}/> New chat</button>}
              <span className="coming-soon">COMING INTO FOCUS</span>
              <button className="capture-button" onClick={() => setActive("Home")}>Back to your home <ArrowRight size={15}/></button>
            </section>
          )}
          <footer className="footer-note">MADE FOR THE MOMENTS THAT MATTER <span>✳</span> LUMO © 2026</footer>
        </div>
      </section>

      {createOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setCreateOpen(false); }}>
        <section className="create-modal" role="dialog" aria-modal="true" aria-labelledby="create-title">
          <div className="modal-top"><span className="eyebrow">SAVE THIS MOMENT</span><button onClick={() => setCreateOpen(false)} aria-label="Close"><X size={19}/></button></div>
          <div className="modal-icon"><Camera size={22}/></div>
          <h2 id="create-title">A moment worth keeping.</h2>
          <p>Use your phone camera to capture a photo or record a video. You can also choose existing media.</p>
          <div className="capture-options">
            <label className="capture-choice" htmlFor="camera-photo"><Camera size={18}/><span>Take photo</span></label>
            <label className="capture-choice" htmlFor="camera-video"><Aperture size={18}/><span>Record video</span></label>
            <label className="capture-choice" htmlFor="gallery-media"><ImagePlus size={18}/><span>Choose media</span></label>
          </div>
          <input className="media-input" id="camera-photo" type="file" accept="image/*" capture="environment" onChange={(event) => { const file = event.target.files?.[0]; if (file) setSelectedMedia({ url: URL.createObjectURL(file), type: "image", name: file.name }); }} />
          <input className="media-input" id="camera-video" type="file" accept="video/*" capture="environment" onChange={(event) => { const file = event.target.files?.[0]; if (file) setSelectedMedia({ url: URL.createObjectURL(file), type: "video", name: file.name }); }} />
          <input className="media-input" id="gallery-media" type="file" accept="image/*,video/*" onChange={(event) => { const file = event.target.files?.[0]; if (file) setSelectedMedia({ url: URL.createObjectURL(file), type: file.type.startsWith("video/") ? "video" : "image", name: file.name }); }} />
          {selectedMedia && <div className="selected-media"><span>{selectedMedia.type === "video" ? "VIDEO READY" : "PHOTO READY"} · {selectedMedia.name}</span>{selectedMedia.type === "image" ? <img src={selectedMedia.url} alt="Selected moment preview"/> : <video src={selectedMedia.url} controls playsInline />}</div>}
          <label htmlFor="moment-caption">ADD A NOTE (OPTIONAL)</label>
          <textarea id="moment-caption" value={caption} onChange={(event) => setCaption(event.target.value)} placeholder="The little things, the big feelings..." rows={2}/>
          <div className="privacy-note"><Check size={14}/> Private preview · media stays in this browser session.</div>
          <button className="publish-button" onClick={publishMoment} disabled={!selectedMedia}>Share this moment <ArrowUpRight size={15}/></button>
        </section>
      </div>}
      {toast && <div className="toast"><Check size={15}/>{toast}</div>}
      <nav className="mobile-nav glass-taskbar" aria-label="Primary navigation">
        <button className={active === "Home" ? "mobile-nav-item selected" : "mobile-nav-item"} aria-current={active === "Home" ? "page" : undefined} onClick={() => setActive("Home")}><Home size={19}/><span>Home</span></button>
        <button className={active === "Chats" ? "mobile-nav-item selected" : "mobile-nav-item"} aria-current={active === "Chats" ? "page" : undefined} onClick={() => setActive("Chats")}><MessageCircle size={19}/><span>Chats</span></button>
        <button className="mobile-nav-item create-nav" onClick={() => { setCreateOpen(true); }} aria-label="Capture a moment" aria-haspopup="dialog"><span className="create-nav-icon"><Plus size={21}/></span><span>Capture</span></button>
        <button className={active === "Memories" ? "mobile-nav-item selected" : "mobile-nav-item"} aria-current={active === "Memories" ? "page" : undefined} onClick={() => setActive("Memories")}><CalendarDays size={19}/><span>Memories</span></button>
        <button className={active === "Profile" ? "mobile-nav-item selected" : "mobile-nav-item"} aria-current={active === "Profile" ? "page" : undefined} onClick={() => setActive("Profile")}><UserRound size={19}/><span>Profile</span></button>
      </nav>
    </main>
  );
}