"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, ArrowUpRight, Check, Copy, Link2, MessageCircle, MoreHorizontal,
  Plus, Search, Send, Users, X, UserRoundPlus, MessagesSquare, ShieldCheck
} from "lucide-react";

type ChatMessage = { id: string; text: string; sentAt: string; mine: boolean };
type ChatRecord = {
  id: string;
  type: "direct" | "group";
  name: string;
  description?: string;
  members: string[];
  inviteCode?: string;
  messages: ChatMessage[];
  updatedAt: number;
};

const STORAGE_KEY = "lumo:chats:v1";

function makeId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `lumo-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function makeInviteCode() {
  return Math.random().toString(36).slice(2, 8).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
}

export default function ChatsPanel({ notify }: { notify: (message: string) => void }) {
  const notifyRef = useRef(notify);
  notifyRef.current = notify;
  const [chats, setChats] = useState<ChatRecord[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState<"all" | "direct" | "group">("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modal, setModal] = useState<"direct" | "group" | null>(null);
  const [directName, setDirectName] = useState("");
  const [groupName, setGroupName] = useState("");
  const [groupDescription, setGroupDescription] = useState("");
  const [groupMembers, setGroupMembers] = useState("");
  const [message, setMessage] = useState("");
  const [inviteLink, setInviteLink] = useState("");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ChatRecord[];
        if (Array.isArray(parsed)) setChats(parsed.filter((item) => item && typeof item.id === "string" && (item.type === "direct" || item.type === "group")));
      }
    } catch {
      notifyRef.current("Saved chats could not be loaded. You can still create new ones.");
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(chats)); }
    catch { notifyRef.current("Browser storage is unavailable. Chats will last for this session."); }
  }, [chats, loaded]);

  const filteredChats = useMemo(() => chats
    .filter((chat) => filter === "all" || chat.type === filter)
    .filter((chat) => `${chat.name} ${chat.description ?? ""} ${chat.members.join(" ")}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => b.updatedAt - a.updatedAt), [chats, filter, search]);

  const selected = chats.find((chat) => chat.id === selectedId) ?? null;

  function createDirect() {
    const name = directName.trim();
    if (!name) return;
    const existing = chats.find((chat) => chat.type === "direct" && chat.name.toLowerCase() === name.toLowerCase());
    if (existing) {
      setSelectedId(existing.id);
      setModal(null);
      setDirectName("");
      return;
    }
    const next: ChatRecord = { id: makeId(), type: "direct", name, members: ["You", name], messages: [], updatedAt: Date.now() };
    setChats((current) => [next, ...current]);
    setSelectedId(next.id);
    setDirectName("");
    setModal(null);
    notify("Your direct chat is ready in this preview.");
  }

  function createGroup() {
    const name = groupName.trim();
    if (!name) return;
    const members = groupMembers.split(",").map((value) => value.trim()).filter(Boolean);
    const code = makeInviteCode();
    const next: ChatRecord = {
      id: makeId(), type: "group", name, description: groupDescription.trim(),
      members: ["You", ...members], inviteCode: code, messages: [], updatedAt: Date.now()
    };
    setChats((current) => [next, ...current]);
    setSelectedId(next.id);
    setInviteLink(`${window.location.origin}/join/${code}`);
    setGroupName("");
    setGroupDescription("");
    setGroupMembers("");
    setModal(null);
    notify("Group created. Your invitation link is ready.");
  }

  async function copyInvite(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      notify("Group invitation link copied.");
    } catch {
      setInviteLink(link);
      notify("Copy isn't available here. Select the link to copy it manually.");
    }
  }

  function sendMessage() {
    if (!selected || !message.trim()) return;
    const nextMessage: ChatMessage = { id: makeId(), text: message.trim(), sentAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), mine: true };
    setChats((current) => current.map((chat) => chat.id === selected.id ? { ...chat, messages: [...chat.messages, nextMessage], updatedAt: Date.now() } : chat));
    setMessage("");
  }

  return (
    <section className="chats-page">
      <div className="chats-heading">
        <div><span className="eyebrow">YOUR PEOPLE, IN ONE PLACE</span><h1>Conversations, <em>closer.</em></h1><p>Private conversations and shared spaces for the people who matter.</p></div>
        <div className="chat-create-actions">
          <button className="chat-secondary-button" onClick={() => setModal("direct")}><MessageCircle size={16}/> New chat</button>
          <button className="chat-primary-button" onClick={() => setModal("group")}><Users size={16}/> Create group</button>
        </div>
      </div>

      <div className={selected ? "chat-workspace conversation-open" : "chat-workspace"}>
        <aside className="chat-list-panel">
          <div className="chat-list-top"><div><span className="eyebrow">INBOX</span><h2>Your chats</h2></div><button className="chat-icon-action" aria-label="Create a chat" onClick={() => setModal("direct")}><Plus size={18}/></button></div>
          <div className="chat-search"><Search size={15}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search conversations"/></div>
          <div className="chat-filters" role="tablist" aria-label="Filter chats">
            {(["all", "direct", "group"] as const).map((value) => <button key={value} className={filter === value ? "active" : ""} onClick={() => setFilter(value)}>{value === "all" ? "All" : value === "direct" ? "Direct" : "Groups"}</button>)}
          </div>
          <div className="chat-list">
            {filteredChats.map((chat) => {
              const last = chat.messages[chat.messages.length - 1];
              return <button key={chat.id} className={selectedId === chat.id ? "chat-list-item selected" : "chat-list-item"} onClick={() => setSelectedId(chat.id)}>
                <span className={chat.type === "group" ? "chat-avatar group-avatar" : "chat-avatar"}>{chat.type === "group" ? <Users size={19}/> : chat.name.slice(0, 1).toUpperCase()}</span>
                <span className="chat-list-copy"><b>{chat.name}</b><small>{last?.text ?? (chat.type === "group" ? `${chat.members.length} members · Group` : "Start a conversation")}</small></span>
                <span className="chat-list-meta">{last?.sentAt ?? ""}</span>
              </button>;
            })}
            {filteredChats.length === 0 && <div className="chat-empty-list"><MessagesSquare size={22}/><b>No conversations yet</b><span>Start a direct chat or create a group to bring everyone together.</span></div>}
          </div>
          <div className="chat-list-foot"><ShieldCheck size={14}/> Your conversations stay in this browser preview.</div>
        </aside>

        <section className="chat-conversation">
          {selected ? <>
            <header className="conversation-header">
              <button className="chat-back-button" onClick={() => setSelectedId(null)} aria-label="Back to chats"><ArrowLeft size={17}/></button>
              <span className={selected.type === "group" ? "chat-avatar group-avatar" : "chat-avatar"}>{selected.type === "group" ? <Users size={19}/> : selected.name.slice(0, 1).toUpperCase()}</span>
              <div className="conversation-title"><b>{selected.name}</b><small>{selected.type === "group" ? `${selected.members.length} members · Group chat` : "Direct conversation"}</small></div>
              {selected.type === "group" && <button className="chat-secondary-button invite-header-button" onClick={() => { const link = `${window.location.origin}/join/${selected.inviteCode}`; setInviteLink(link); void copyInvite(link); }}><Link2 size={15}/> Invite</button>}
              <button className="chat-icon-action" aria-label="More chat options" onClick={() => notify("More conversation settings will be added with account support.")}><MoreHorizontal size={19}/></button>
            </header>
            {selected.type === "group" && <div className="group-info-strip"><div><b>{selected.name}</b><span>{selected.description || "A private space for shared moments."}</span></div><button onClick={() => { const link = `${window.location.origin}/join/${selected.inviteCode}`; setInviteLink(link); void copyInvite(link); }}>Copy invite link <ArrowUpRight size={13}/></button></div>}
            <div className="message-history">
              {selected.messages.length === 0 ? <div className="conversation-welcome"><span className="welcome-orbit"><MessageCircle size={22}/></span><span className="eyebrow">A LITTLE SPACE FOR YOU</span><h2>{selected.type === "group" ? "Bring the conversation together." : "Every good conversation starts somewhere."}</h2><p>{selected.type === "group" ? "Share the invite link with your people and start planning your next moment." : "Send a first message to get this conversation going."}</p></div> : selected.messages.map((item) => <div key={item.id} className={item.mine ? "message-row mine" : "message-row"}><div className="message-bubble">{item.text}<small>{item.sentAt}</small></div></div>)}
            </div>
            <form className="message-composer" onSubmit={(event) => { event.preventDefault(); sendMessage(); }}><input value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Write a message..." aria-label="Write a message"/><button type="submit" disabled={!message.trim()} aria-label="Send message"><Send size={17}/></button></form>
          </> : <div className="chat-welcome-panel"><span className="welcome-orbit"><MessagesSquare size={24}/></span><span className="eyebrow">LUMO CHATS</span><h2>Make room for <em>conversation.</em></h2><p>Choose a conversation or create a new space for the people you want to keep close.</p><div className="welcome-actions"><button className="chat-secondary-button" onClick={() => setModal("direct")}><MessageCircle size={15}/> Start a chat</button><button className="chat-primary-button" onClick={() => setModal("group")}><Users size={15}/> Create a group</button></div></div>}
        </section>
      </div>

      {inviteLink && <div className="invite-card"><div className="invite-card-icon"><Link2 size={17}/></div><div className="invite-card-copy"><b>Group invitation link generated</b><span>Share this link with people you want to invite.</span><input readOnly value={inviteLink} onFocus={(event) => event.currentTarget.select()} aria-label="Generated group invitation link"/></div><button className="chat-primary-button" onClick={() => void copyInvite(inviteLink)}><Copy size={14}/> Copy link</button><button className="chat-icon-action" aria-label="Dismiss invitation link" onClick={() => setInviteLink("")}><X size={16}/></button></div>}

      {modal && <div className="chat-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
        <section className="chat-modal" role="dialog" aria-modal="true" aria-labelledby="chat-modal-title">
          <div className="chat-modal-top"><span className="eyebrow">{modal === "group" ? "CREATE A SHARED SPACE" : "START A CONVERSATION"}</span><button className="chat-icon-action" onClick={() => setModal(null)} aria-label="Close"><X size={18}/></button></div>
          <span className="chat-modal-symbol">{modal === "group" ? <Users size={21}/> : <MessageCircle size={21}/>}</span>
          <h2 id="chat-modal-title">{modal === "group" ? "Bring your people together." : "Start with one person."}</h2>
          <p>{modal === "group" ? "Give your group a name and a little context. You can invite everyone with a private link." : "Create a direct conversation by entering the person's name."}</p>
          {modal === "group" ? <form onSubmit={(event) => { event.preventDefault(); createGroup(); }}>
            <label htmlFor="group-name">GROUP NAME</label><input id="group-name" value={groupName} onChange={(event) => setGroupName(event.target.value)} placeholder="e.g. The weekend crew" maxLength={48} required autoFocus/>
            <label htmlFor="group-description">DESCRIPTION</label><textarea id="group-description" value={groupDescription} onChange={(event) => setGroupDescription(event.target.value)} placeholder="What brings this group together?" rows={3} maxLength={180}/>
            <label htmlFor="group-members">ADD PEOPLE <span>(OPTIONAL · SEPARATE NAMES WITH COMMAS)</span></label><input id="group-members" value={groupMembers} onChange={(event) => setGroupMembers(event.target.value)} placeholder="Aarav, Maya, Riya"/>
            <div className="chat-modal-note"><ShieldCheck size={14}/> Invite links are generated for this browser prototype.</div>
            <button className="chat-primary-button modal-submit" type="submit"><Users size={15}/> Create group <ArrowUpRight size={14}/></button>
          </form> : <form onSubmit={(event) => { event.preventDefault(); createDirect(); }}>
            <label htmlFor="direct-name">PERSON'S NAME</label><input id="direct-name" value={directName} onChange={(event) => setDirectName(event.target.value)} placeholder="Enter a name" maxLength={60} required autoFocus/>
            <div className="chat-modal-note"><ShieldCheck size={14}/> Contact discovery will be connected with accounts.</div>
            <button className="chat-primary-button modal-submit" type="submit"><MessageCircle size={15}/> Create chat <ArrowUpRight size={14}/></button>
          </form>}
        </section>
      </div>}
    </section>
  );
}
