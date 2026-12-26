"use client";

import { FormEvent, useEffect, useState } from "react";
import { ArrowUpRight, Camera, MapPin, Save, ShieldCheck, UserRound } from "lucide-react";
import { authClient } from "@/lib/auth-client";

type Profile = { id: string; name: string; email: string; username: string | null; image: string | null; bio: string | null; location: string | null; createdAt: string };
type ProfileResponse = { profile: Profile; stats: { memories: number } };

async function responseError(response: Response) {
  try { const body = await response.json(); return body.error ?? "Something went wrong."; }
  catch { return "Something went wrong. Please try again."; }
}

export default function ProfilePanel({ notify }: { notify: (message: string) => void }) {
  const { data: session, isPending } = authClient.useSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [memoryCount, setMemoryCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [image, setImage] = useState("");

  useEffect(() => {
    if (isPending) return;
    if (!session) { window.location.assign("/sign-in"); return; }
    let active = true;
    fetch("/api/profile", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(await responseError(response));
        return response.json() as Promise<ProfileResponse>;
      })
      .then((data) => {
        if (!active) return;
        setProfile(data.profile);
        setMemoryCount(data.stats.memories);
        setName(data.profile.name ?? "");
        setUsername(data.profile.username ?? "");
        setBio(data.profile.bio ?? "");
        setLocation(data.profile.location ?? "");
        setImage(data.profile.image ?? "");
      })
      .catch((error) => notify(error instanceof Error ? error.message : "Unable to load your profile."))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [session, isPending, notify]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, username, bio, location, image }),
      });
      if (!response.ok) throw new Error(await responseError(response));
      const data = await response.json() as { profile: Profile };
      setProfile(data.profile);
      notify("Your profile has been updated.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Unable to save your profile.");
    } finally { setSaving(false); }
  }

  if (loading || isPending) return <section className="profile-panel"><p className="panel-loading">Preparing your personal space…</p></section>;
  if (!profile) return <section className="profile-panel"><p className="panel-loading">Your profile could not be loaded. Please refresh.</p></section>;

  return (
    <section className="profile-panel">
      <div className="profile-hero">
        <div className="profile-hero-copy"><span className="eyebrow">YOUR SPACE · YOUR STORY</span><h1>A little more <em>you.</em></h1><p>Keep the details that help your people know you better.</p></div>
        <div className="profile-hero-avatar">{image ? <img src={image} alt="" /> : <span>{name.slice(0, 1).toUpperCase()}</span>}<i><UserRound size={14}/></i></div>
      </div>
      <div className="profile-stats">
        <div><span>MEMORIES KEPT</span><b>{memoryCount}</b></div>
        <div><span>MEMBER SINCE</span><b>{new Date(profile.createdAt).toLocaleDateString(undefined, { month: "short", year: "numeric" })}</b></div>
        <div><span>ACCOUNT</span><b><ShieldCheck size={14}/> Private</b></div>
      </div>
      <form className="profile-form" onSubmit={save}>
        <div className="profile-form-heading"><div><span className="eyebrow">PROFILE DETAILS</span><h2>The essentials</h2></div><span className="profile-private"><ShieldCheck size={13}/> Only you can edit these</span></div>
        <div className="profile-form-grid">
          <label><span>DISPLAY NAME</span><input value={name} onChange={(event) => setName(event.target.value)} maxLength={60} required /></label>
          <label><span>USERNAME</span><div className="profile-input-prefix"><b>@</b><input value={username} onChange={(event) => setUsername(event.target.value)} maxLength={24} placeholder="yourname"/></div><small>3–24 letters, numbers or underscores.</small></label>
          <label className="profile-full"><span>ABOUT YOU</span><textarea value={bio} onChange={(event) => setBio(event.target.value)} maxLength={180} rows={3} placeholder="A few words about what makes you, you…"/><small>{bio.length}/180</small></label>
          <label><span>BASED IN</span><div className="profile-input-prefix"><MapPin size={15}/><input value={location} onChange={(event) => setLocation(event.target.value)} maxLength={80} placeholder="City, country"/></div></label>
          <label><span>PROFILE PHOTO URL</span><div className="profile-input-prefix"><Camera size={15}/><input type="url" value={image} onChange={(event) => setImage(event.target.value)} placeholder="https://…"/></div><small>Use a public HTTPS image link for now.</small></label>
        </div>
        <div className="profile-form-footer"><span>Your email · {profile.email}</span><button className="profile-save" type="submit" disabled={saving}><Save size={15}/>{saving ? "Saving…" : "Save changes"}<ArrowUpRight size={14}/></button></div>
      </form>
    </section>
  );
}
