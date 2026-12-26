"use client";

import dynamic from "next/dynamic";
import { FormEvent, useEffect, useState } from "react";
import { ArrowUpRight, CalendarDays, Crosshair, Globe2, LockKeyhole, MapPin, Plus, Sparkles, Trash2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import type { MapMemory } from "./MemoryMap";

const MemoryMap = dynamic(() => import("./MemoryMap"), { ssr: false, loading: () => <div className="memory-map-loading">Loading map…</div> });
type Memory = Omit<MapMemory, "latitude" | "longitude"> & { createdAt: string; isPublic: boolean; latitude: number | null; longitude: number | null };
const feelings = ["Grateful","Happy","Peaceful","Excited","Nostalgic","Loved","Proud","Thoughtful","Adventurous","Calm","Inspired","Bittersweet"];
async function responseError(response: Response) {
  try { const body = await response.json(); return body.error ?? "Something went wrong."; }
  catch { return "Something went wrong. Please try again."; }
}

export default function MemoriesPanel({ notify }: { notify: (message: string) => void }) {
  const { data: session, isPending } = authClient.useSession();
  const [memories, setMemories] = useState<Memory[]>([]);
  const [publicMemories, setPublicMemories] = useState<MapMemory[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [location, setLocation] = useState("");
  const [placeId, setPlaceId] = useState("");
  const [placeType, setPlaceType] = useState("");
  const [placeQuery, setPlaceQuery] = useState("");
  const [placeResults, setPlaceResults] = useState<Array<{placeId:string;name:string;address:string;types:string[]}>>([]);
  const [placeSearching, setPlaceSearching] = useState(false);
  const [nearbyCategory, setNearbyCategory] = useState("cafe");
  const [nearbyPlaces, setNearbyPlaces] = useState<Array<{placeId:string;name:string;address:string;latitude:number;longitude:number;types:string[]}>>([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [mood, setMood] = useState("Grateful");
  const [customMood, setCustomMood] = useState("");
  const [happenedAt, setHappenedAt] = useState(new Date().toISOString().slice(0, 10));
  const [pin, setPin] = useState<{ latitude: number; longitude: number } | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number] | null>(null);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [showMap, setShowMap] = useState(true);

  async function load() {
    const [mine, shared] = await Promise.all([fetch("/api/memories", { cache: "no-store" }), fetch("/api/memories/map", { cache: "no-store" })]);
    if (!mine.ok) throw new Error(await responseError(mine));
    if (!shared.ok) throw new Error(await responseError(shared));
    const mineData = await mine.json(); const sharedData = await shared.json();
    setMemories(mineData.memories ?? []); setPublicMemories(sharedData.memories ?? []);
  }

  useEffect(() => {
    if (isPending) return;
    if (!session) { window.location.assign("/sign-in"); return; }
    let active = true;
    Promise.all([fetch("/api/memories", { cache: "no-store" }), fetch("/api/memories/map", { cache: "no-store" })])
      .then(async ([mine, shared]) => {
        if (!mine.ok) throw new Error(await responseError(mine));
        if (!shared.ok) throw new Error(await responseError(shared));
        return Promise.all([mine.json(), shared.json()]);
      })
      .then(([mine, shared]) => { if (active) { setMemories(mine.memories ?? []); setPublicMemories(shared.memories ?? []); } })
      .catch((error) => notify(error instanceof Error ? error.message : "Unable to load your memories."))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [session, isPending, notify]);

  function useGPS() {
    if (!navigator.geolocation) { notify("Location is not supported by this browser."); return; }
    setGpsBusy(true);
    navigator.geolocation.getCurrentPosition((position) => {
      const point = { latitude: Number(position.coords.latitude.toFixed(6)), longitude: Number(position.coords.longitude.toFixed(6)) };
      setPin(point); setMapCenter([point.latitude, point.longitude]);
      setLocation((current) => current || "Current location");
      setGpsBusy(false); notify("GPS location added. Adjust the pin on the map if needed.");
    }, (error) => {
      setGpsBusy(false);
      notify(error.code === error.PERMISSION_DENIED ? "Location permission was denied. Allow location access in your browser settings." : "Could not get your location. Try placing the pin manually.");
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  }

  useEffect(() => {
    const query = placeQuery.trim();
    if (query.length < 3) { setPlaceResults([]); setPlaceSearching(false); return; }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setPlaceSearching(true);
      try {
        const response = await fetch(`/api/places/autocomplete?q=${encodeURIComponent(query)}`, { signal: controller.signal });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error ?? "Place search is unavailable.");
        setPlaceResults(body.suggestions ?? []);
      } catch (error) { if (!controller.signal.aborted) notify(error instanceof Error ? error.message : "Place search failed."); }
      finally { if (!controller.signal.aborted) setPlaceSearching(false); }
    }, 300);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [placeQuery, notify]);

  async function selectPlace(place: {placeId:string;name:string;address:string}) {
    try {
      const response = await fetch(`/api/places/details?placeId=${encodeURIComponent(place.placeId)}`);
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Unable to load place details.");
      const item = body.place;
      setLocation(item.name || place.name);
      setPlaceId(item.placeId); setPlaceType(item.primaryType ?? item.types?.[0] ?? "point_of_interest");
      setPin({ latitude: item.latitude, longitude: item.longitude }); setMapCenter([item.latitude, item.longitude]);
      setPlaceQuery(item.name || place.name); setPlaceResults([]); setNearbyPlaces([]);
    } catch (error) { notify(error instanceof Error ? error.message : "Unable to select this place."); }
  }

  async function loadNearby(category = nearbyCategory) {
    if (!pin) { notify("Use GPS or place a map pin first to discover nearby places."); return; }
    setNearbyCategory(category); setNearbyLoading(true);
    try {
      const response = await fetch(`/api/places/nearby?lat=${pin.latitude}&lng=${pin.longitude}&category=${encodeURIComponent(category)}`);
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Nearby places are unavailable.");
      setNearbyPlaces(body.places ?? []);
    } catch (error) { notify(error instanceof Error ? error.message : "Nearby search failed."); }
    finally { setNearbyLoading(false); }
  }

  async function addMemory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pin) { notify("Add a GPS location or tap the map to place a pin."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/memories", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, note, location, mood: mood === "Other" ? customMood.trim() : mood, happenedAt: new Date(happenedAt + "T12:00:00").toISOString(), latitude: pin.latitude, longitude: pin.longitude, placeId: placeId || null, placeType: placeType || null, isPublic: false }),
      });
      if (!response.ok) throw new Error(await responseError(response));
      const body = await response.json();
      setMemories((current) => [body.memory, ...current]);
      setTitle(""); setNote(""); setLocation(""); setPlaceId(""); setPlaceType(""); setPlaceQuery(""); setNearbyPlaces([]); setMood("Grateful"); setCustomMood(""); setPin(null); setHappenedAt(new Date().toISOString().slice(0, 10)); setCreating(false);
      notify("Memory saved with its map pin. You can choose to share it on the map.");
    } catch (error) { notify(error instanceof Error ? error.message : "Unable to save this memory."); }
    finally { setBusy(false); }
  }

  async function toggleVisibility(memory: Memory) {
    if (!memory.isPublic && !window.confirm("Share this memory publicly? Anyone viewing the LUMO map can see its title, note, place and exact pinned coordinates. Continue only if this location is safe to share.")) return;
    try {
      const response = await fetch(`/api/memories/${memory.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isPublic: !memory.isPublic }) });
      if (!response.ok) throw new Error(await responseError(response));
      setMemories((current) => current.map((item) => item.id === memory.id ? { ...item, isPublic: !item.isPublic } : item));
      await load();
      notify(memory.isPublic ? "Memory removed from the public map." : "Memory is now visible on the public map.");
    } catch (error) { notify(error instanceof Error ? error.message : "Unable to update map visibility."); }
  }

  async function removeMemory(id: string) {
    if (!window.confirm("Delete this memory permanently?")) return;
    try {
      const response = await fetch(`/api/memories/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error(await responseError(response));
      setMemories((current) => current.filter((memory) => memory.id !== id));
      await load(); notify("Memory deleted.");
    } catch (error) { notify(error instanceof Error ? error.message : "Unable to delete this memory."); }
  }

  if (loading || isPending) return <section className="memories-panel"><p className="panel-loading">Opening your archive…</p></section>;

  return (
    <section className="memories-panel">
      <div className="memories-hero">
        <div><span className="eyebrow"><Sparkles size={12}/> YOUR PERSONAL ARCHIVE</span><h1>Little things, <em>kept forever.</em></h1><p>A private collection of the moments you don't want to lose.</p></div>
        <div className="memories-total"><b>{memories.length.toString().padStart(2, "0")}</b><span>MOMENTS KEPT</span></div>
      </div>
      <section className="memory-discover">
        <div className="memory-map-heading"><div><span className="eyebrow"><Globe2 size={12}/> LUMO PLACE MAP</span><h2>Moments around the world.</h2><p>Explore places people chose to share. Private memories never appear here.</p></div><button className="memory-map-toggle" onClick={() => setShowMap((value) => !value)}>{showMap ? "Hide map" : "Explore map"}</button></div>
        {showMap && <div className="memory-map-frame"><MemoryMap memories={publicMemories} /><div className="memory-map-count">{publicMemories.length} shared {publicMemories.length === 1 ? "moment" : "moments"}</div></div>}
        {publicMemories.length > 0 && <div className="public-memory-strip">{publicMemories.slice(0,6).map((item) => <article key={item.id}><span>{item.mood ?? "A MOMENT"}</span><b>{item.title}</b><small><MapPin size={11}/>{item.location ?? "Pinned place"}</small></article>)}</div>}
      </section>
      <div className="memories-toolbar"><div><span className="eyebrow">YOUR TIMELINE</span><h2>Collected moments</h2></div><button className="profile-save" onClick={() => setCreating((value) => !value)}><Plus size={15}/>{creating ? "Close" : "Keep a moment"}<ArrowUpRight size={14}/></button></div>
      {creating && <form className="memory-create-form" onSubmit={addMemory}>
        <div className="profile-form-heading"><div><span className="eyebrow">A MOMENT TO KEEP</span><h2>What happened?</h2></div></div>
        <label><span>GIVE IT A NAME</span><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="The evening we all laughed…" maxLength={100} required autoFocus/></label>
        <label><span>THE STORY (OPTIONAL)</span><textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} maxLength={1000} placeholder="Write down the little details you want to remember…"/></label>
        <div className="memory-location-tools"><div><span className="eyebrow">PIN THE PLACE</span><p>Use GPS for your current position, or tap anywhere on the map to drop a precise pin.</p></div><button type="button" className="gps-button" onClick={useGPS} disabled={gpsBusy}><Crosshair size={15}/>{gpsBusy ? "Finding GPS…" : "Use my GPS"}</button></div>
        <label className="memory-place-search"><span>SEARCH ANY PLACE IN THE WORLD</span><input value={placeQuery} onChange={(event) => { setPlaceQuery(event.target.value); setPlaceId(""); setPlaceType(""); }} maxLength={160} placeholder="Search cafes, malls, gardens, landmarks, addresses…"/>{placeSearching && <small>Searching live places…</small>}{placeResults.length > 0 && <div className="memory-place-results">{placeResults.map((place) => <button type="button" key={place.placeId} onClick={() => void selectPlace(place)}><b>{place.name}</b><small>{place.address}</small></button>)}</div>}</label>
        <label><span>PLACE LABEL (OPTIONAL)</span><input value={location} onChange={(event) => setLocation(event.target.value)} maxLength={120} placeholder="Add a personal name for this place"/></label>
        {pin && <div className="memory-nearby"><div><span className="eyebrow">DISCOVER AROUND THIS PIN</span><p>Live nearby suggestions based on the selected coordinates.</p></div><div className="memory-nearby-categories">{[{id:"cafe",label:"Cafes"},{id:"restaurant",label:"Restaurants"},{id:"shopping_mall",label:"Malls"},{id:"park",label:"Parks & gardens"},{id:"tourist_attraction",label:"Attractions"},{id:"museum",label:"Museums"}].map((item) => <button type="button" key={item.id} className={nearbyCategory===item.id?"active":""} onClick={() => void loadNearby(item.id)}>{item.label}</button>)}</div>{nearbyLoading && <small>Finding places nearby…</small>}{nearbyPlaces.length > 0 && <div className="memory-place-results">{nearbyPlaces.map((place) => <button type="button" key={place.placeId} onClick={() => void selectPlace({placeId:place.placeId,name:place.name,address:place.address})}><b>{place.name}</b><small>{place.address}</small></button>)}</div>}</div>}
        <div className="memory-pin-status">{pin ? <><MapPin size={14}/> Pin set: {pin.latitude.toFixed(5)}, {pin.longitude.toFixed(5)}</> : <><MapPin size={14}/> No pin selected yet</>}</div>
        <div className="memory-picker-map"><MemoryMap memories={[]} draftPoint={pin} onPick={(point) => { setPin(point); setMapCenter([point.latitude, point.longitude]); }} center={mapCenter}/></div>
        <div className="memory-form-grid">
          <label><span>WHEN</span><input type="date" value={happenedAt} onChange={(event) => setHappenedAt(event.target.value)} required/></label>
          <label><span>THE FEELING</span><select value={mood} onChange={(event) => setMood(event.target.value)}>{[...feelings,"Other"].map((item) => <option key={item}>{item}</option>)}</select></label>
          {mood === "Other" && <label><span>YOUR OWN FEELING</span><input value={customMood} onChange={(event) => setCustomMood(event.target.value)} maxLength={32} placeholder="Describe it in your own words" required/></label>}
        </div>
        <div className="memory-form-actions"><span><LockKeyhole size={13}/> Private by default · You control sharing</span><button className="profile-save" type="submit" disabled={busy || !pin}>{busy ? "Saving…" : "Save memory"}<ArrowUpRight size={14}/></button></div>
      </form>}
      {memories.length === 0 && !creating ? <div className="memories-empty"><div><CalendarDays size={25}/></div><h3>Your story starts here.</h3><p>Save a small detail, a day out, a conversation or anything you want to revisit.</p><button className="profile-save" onClick={() => setCreating(true)}><Plus size={15}/> Add your first memory</button></div> : (
        <div className="memory-timeline">
          {memories.map((memory, index) => <article className="memory-entry" key={memory.id}>
            <div className="memory-date"><b>{new Date(memory.happenedAt).toLocaleDateString(undefined, { day: "2-digit" })}</b><span>{new Date(memory.happenedAt).toLocaleDateString(undefined, { month: "short", year: "numeric" })}</span></div>
            <div className="memory-entry-card"><div className={`memory-entry-art art-${index % 4}`}><span>{memory.mood ?? "A MOMENT"}</span><button aria-label="Delete memory" onClick={() => void removeMemory(memory.id)}><Trash2 size={15}/></button><i>{String(index + 1).padStart(2, "0")}</i></div><div className="memory-entry-copy"><h3>{memory.title}</h3>{memory.note && <p>{memory.note}</p>}<div>{memory.location && <span><MapPin size={12}/>{memory.location}</span>}<span><CalendarDays size={12}/>{new Date(memory.happenedAt).toLocaleDateString()}</span></div><button className="memory-visibility" onClick={() => void toggleVisibility(memory)}>{memory.isPublic ? <><Globe2 size={12}/> Shared on map · Make private</> : <><LockKeyhole size={12}/> Private · Share on map</>}</button></div></div>
          </article>)}
        </div>
      )}
      <p className="memories-footnote">YOUR PRIVATE MEMORIES STAY PRIVATE UNLESS YOU CHOOSE TO SHARE THEM</p>
    </section>
  );
}
