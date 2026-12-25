"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, Check, Link2, Users } from "lucide-react";
import { authClient } from "@/lib/auth-client";

type InviteInfo = { groupId: string; name: string; description?: string | null; memberCount: number; expiresAt: string };

export default function JoinGroupPage() {
  const params = useParams<{ code: string }>();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [invite, setInvite] = useState<InviteInfo | null>(null);
  const [checked, setChecked] = useState(false);
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/invites/${encodeURIComponent(params.code)}`, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("This invitation is invalid or has expired.");
        return response.json();
      })
      .then((body) => { if (active) setInvite(body.invite); })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "This invitation is unavailable."); })
      .finally(() => { if (active) setChecked(true); });
    return () => { active = false; };
  }, [params.code]);

  async function joinGroup() {
    if (!session) {
      window.location.assign(`/sign-in?returnTo=${encodeURIComponent(`/join/${params.code}`)}`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/invites/${encodeURIComponent(params.code)}`, { method: "POST" });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        if (response.status === 401) {
          window.location.assign(`/sign-in?returnTo=${encodeURIComponent(`/join/${params.code}`)}`);
          return;
        }
        throw new Error(body.error || "Unable to join this group.");
      }
      setJoined(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to join this group.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="join-page">
      <div className="join-card">
        <Link className="join-brand" href="/">LUMO</Link>
        <span className="join-mark"><Link2 size={21}/></span>
        <span className="eyebrow">A PLACE HAS BEEN SAVED FOR YOU</span>
        {!checked || sessionPending ? <h1>Opening your invitation…</h1> : invite ? <>
          <h1>You're invited to <em>{invite.name}.</em></h1>
          <p>{invite.description || "A private space to share conversations and moments with your people."}</p>
          <div className="join-details"><Users size={16}/><span>{invite.memberCount} members</span><span>Private group</span></div>
          {joined ? <><div className="join-success"><Check size={16}/> You're in. Your group is ready.</div><button className="chat-primary-button join-button" onClick={() => window.location.assign("/?view=chats")}>Open LUMO Chats <ArrowUpRight size={15}/></button></> : <button className="chat-primary-button join-button" onClick={() => void joinGroup()} disabled={busy}>{busy ? "Joining…" : session ? "Join this group" : "Sign in to join"} <ArrowUpRight size={15}/></button>}
        </> : <>
          <h1>This invitation isn't <em>available.</em></h1>
          <p>{error || "This group invitation may have expired or been revoked."}</p>
          <Link className="chat-secondary-button join-button" href="/">Back to LUMO</Link>
        </>}
        {error && invite && <p className="auth-error">{error}</p>}
        <small className="join-footnote">MOMENTS WORTH KEEPING · LUMO © 2026</small>
      </div>
    </main>
  );
}
