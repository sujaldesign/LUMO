"use client";

import { FormEvent, useEffect, useState } from "react";
import { ArrowUpRight, CalendarDays, MapPin, Plus, Sparkles, Trash2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";

type Memory = { id: string; title: string; note: string | null; location: string | null; mood: string | null; happenedAt: string; createdAt: string };
async function responseError(response: Response) {
  try { const body = await response.json(); return body.error ?? "Something went wrong."; }
  catch { return "Something went wrong. Please try again."; }
}

export default function MemoriesPanel({ notify }: { notify: (message: string) => void }) {
  const { data: session, isPending } = authClient.useSession();
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [location, setLocation] = useState("");
  const [mood, setMood] = useState("Grateful");
  const [happenedAt, setHappenedAt] = useState(new Date().toISOString().slice(0, 10));

  async function load() {
    const response = await fetch("/api/memories", { cache: "no-store" });
    if (!response.ok) throw new Error(await responseError(response));
    const body = await response.json();
    setMemories(body.memories ?? []);
  }

  useEffect(() => {
    if (isPending) return;
    if (!session) { window.location.assign("/sign-in"); return; }
    let active = true;
    fetch("/api/memories", { cache: "no-store" })
      .then(async (response) => { if (!response.ok) throw new Error(await responseError(response)); return response.json(); })
      .then((body) => { if (active) setMemories(body.memories ?? []); })
      .catch((error) => notify(error instanceof Error ? error.message : "Unable to load your memories."))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [session, isPending, notify]);

  async function addMemory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch("/api/memories", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, note, location, mood, happenedAt: new Date(happenedAt + "T12:00:00").toISOString() }),
      });
      if (!response.ok) throw new Error(await responseError(response));
      const body = await response.json();
      setMemories((current) => [body.memory, ...current].sort((a: Memory, b: Memory) => new Date(b.happenedAt).getTime() - new Date(a.happenedAt).getTime()));
      setTitle(""); setNote(""); setLocation(""); setMood("Grateful"); setHappenedAt(new Date().toISOString().slice(0, 10)); setCreating(false);
      notify("A new memory has been saved to your private collection.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Unable to save this memory.");
    } finally { setBusy(false); }
  }

  async function removeMemory(id: string) {
    if (!window.confirm("Delete this memory permanently?")) return;
    try {
      const response = await fetch(`/api/memories/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error(await responseError(response));
      setMemories((current) => current.filter((memory) => memory.id !== id));
      notify("Memory deleted.");
    } catch (error) { notify(error instanceof Error ? error.message : "Unable to delete this memory."); }
  }

  if (loading || isPending) return <section className="memories-panel"><p className="panel-loading">Opening your archive…</p></section>;

  return (
    <section className="memories-panel">
      <div className="memories-hero">
        <div><span className="eyebrow"><Sparkles size={12}/> YOUR PERSONAL ARCHIVE</span><h1>Little things, <em>kept forever.</em></h1><p>A private collection of the moments you don't want to lose.</p></div>
        <div className="memories-total"><b>{memories.length.toString().padStart(2, "0")}</b><span>MOMENTS KEPT</span></div>
      </div>
      <div className="memories-toolbar"><div><span className="eyebrow">YOUR TIMELINE</span><h2>Collected moments</h2></div><button className="profile-save" onClick={() => setCreating((value) => !value)}><Plus size={15}/>{creating ? "Close" : "Keep a moment"}<ArrowUpRight size={14}/></button></div>
      {creating && <form className="memory-create-form" onSubmit={addMemory}>
        <div className="profile-form-heading"><div><span className="eyebrow">A MOMENT TO KEEP</span><h2>What happened?</h2></div></div>
        <label><span>GIVE IT A NAME</span><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="The evening we all laughed…" maxLength={100} required autoFocus/></label>
        <label><span>THE STORY (OPTIONAL)</span><textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} maxLength={1000} placeholder="Write down the little details you want to remember…"/></label>
        <div className="memory-form-grid">
          <label><span>WHEN</span><input type="date" value={happenedAt} onChange={(event) => setHappenedAt(event.target.value)} required/></label>
          <label><span>WHERE (OPTIONAL)</span><input value={location} onChange={(event) => setLocation(event.target.value)} maxLength={120} placeholder="A place worth remembering"/></label>
          <label><span>THE FEELING</span><select value={mood} onChange={(event) => setMood(event.target.value)}>{["Grateful","Happy","Peaceful","Excited","Nostalgic","Loved","Proud","Thoughtful"].map((item) => <option key={item}>{item}</option>)}</select></label>
        </div>
        <div className="memory-form-actions"><span><ShieldCheckIcon/> Private to your account</span><button className="profile-save" type="submit" disabled={busy}>{busy ? "Saving…" : "Save memory"}<ArrowUpRight size={14}/></button></div>
      </form>}
      {memories.length === 0 && !creating ? <div className="memories-empty"><div><CalendarDays size={25}/></div><h3>Your story starts here.</h3><p>Save a small detail, a day out, a conversation or anything you want to revisit.</p><button className="profile-save" onClick={() => setCreating(true)}><Plus size={15}/> Add your first memory</button></div> : (
        <div className="memory-timeline">
          {memories.map((memory, index) => <article className="memory-entry" key={memory.id}>
            <div className="memory-date"><b>{new Date(memory.happenedAt).toLocaleDateString(undefined, { day: "2-digit" })}</b><span>{new Date(memory.happenedAt).toLocaleDateString(undefined, { month: "short", year: "numeric" })}</span></div>
            <div className="memory-entry-card"><div className={`memory-entry-art art-${index % 4}`}><span>{memory.mood ?? "A MOMENT"}</span><button aria-label="Delete memory" onClick={() => void removeMemory(memory.id)}><Trash2 size={15}/></button><i>{String(index + 1).padStart(2, "0")}</i></div><div className="memory-entry-copy"><h3>{memory.title}</h3>{memory.note && <p>{memory.note}</p>}<div>{memory.location && <span><MapPin size={12}/>{memory.location}</span>}<span><CalendarDays size={12}/>{new Date(memory.happenedAt).toLocaleDateString()}</span></div></div></div>
          </article>)}
        </div>
      )}
      <p className="memories-footnote">YOUR MEMORIES ARE PRIVATE · ONLY YOU CAN SEE THIS COLLECTION</p>
    </section>
  );
}

function ShieldCheckIcon() {
  return <span className="memory-private-icon">✳</span>;
}
