"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowUpRight, Check, Link2, Users } from "lucide-react";

type StoredGroup = { id: string; type: "direct" | "group"; name: string; description?: string; members: string[]; inviteCode?: string };

export default function JoinGroupPage() {
  const params = useParams<{ code: string }>();
  const [group, setGroup] = useState<StoredGroup | null>(null);
  const [joined, setJoined] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("lumo:chats:v1");
      const chats = saved ? JSON.parse(saved) as StoredGroup[] : [];
      const match = Array.isArray(chats) ? chats.find((chat) => chat.type === "group" && chat.inviteCode === params.code) : null;
      setGroup(match ?? null);
    } catch {
      setGroup(null);
    } finally {
      setChecked(true);
    }
  }, [params.code]);

  function joinGroup() {
    if (!group) return;
    try {
      const saved = window.localStorage.getItem("lumo:chats:v1");
      const chats = saved ? JSON.parse(saved) as StoredGroup[] : [];
      const updated = chats.map((chat) => chat.id === group.id && !chat.members.includes("Guest")
        ? { ...chat, members: [...chat.members, "Guest"] }
        : chat);
      window.localStorage.setItem("lumo:chats:v1", JSON.stringify(updated));
      setGroup({ ...group, members: group.members.includes("Guest") ? group.members : [...group.members, "Guest"] });
      setJoined(true);
    } catch {
      setJoined(false);
    }
  }

  return (
    <main className="join-page">
      <div className="join-card">
        <a className="join-brand" href="/">LUMO</a>
        <span className="join-mark"><Link2 size={21}/></span>
        <span className="eyebrow">A PLACE HAS BEEN SAVED FOR YOU</span>
        {!checked ? <h1>Opening your invitation…</h1> : group ? <>
          <h1>You're invited to <em>{group.name}.</em></h1>
          <p>{group.description || "A private space to share conversations and moments with your people."}</p>
          <div className="join-details"><Users size={16}/><span>{group.members.length} members</span><span>Private group</span></div>
          {joined ? <div className="join-success"><Check size={16}/> You're in. Open LUMO to find your group.</div> : <button className="chat-primary-button join-button" onClick={joinGroup}>Join this group <ArrowUpRight size={15}/></button>}
        </> : <>
          <h1>This invitation isn't available <em>here yet.</em></h1>
          <p>This preview stores groups on the creator's browser. Cross-device invitations will work once LUMO has its shared backend and accounts.</p>
          <a className="chat-secondary-button join-button" href="/">Back to LUMO</a>
        </>}
        <small className="join-footnote">MOMENTS WORTH KEEPING · LUMO © 2026</small>
      </div>
    </main>
  );
}
