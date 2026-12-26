"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, ArrowUpRight, Copy, Link2, MessageCircle, MoreHorizontal,
  Plus, Search, Send, Users, X, MessagesSquare, ShieldCheck, LogOut
} from "lucide-react";
import { authClient } from "@/lib/auth-client";

type UserResult = { id: string; name: string; username?: string | null; image?: string | null };
type ApiMessage = { id: string; content: string; createdAt: string; sender: { id: string; name: string; image?: string | null } };
type Conversation = {
  id: string;
  type: "DIRECT" | "GROUP";
  title?: string | null;
  description?: string | null;
  members: { id: string; userId: string; role: string; user: UserResult }[];
  messages: ApiMessage[];
  updatedAt: string;
};
type Invite = { id: string; url: string; expiresAt: string; maxUses: number };

async function readError(response: Response) {
  try {
    const body = await response.json();
    return body.error || "Something went wrong. Please try again.";
  } catch {
    return "Something went wrong. Please try again.";
  }
}

export default function ChatsPanel({ notify }: { notify: (message: string) => void }) {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const notifyRef = useRef(notify);
  notifyRef.current = notify;
  const [chats, setChats] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<ApiMessage[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState<"all" | "direct" | "group">("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modal, setModal] = useState<"direct" | "group" | null>(null);
  const [directQuery, setDirectQuery] = useState("");
  const [userResults, setUserResults] = useState<UserResult[]>([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupDescription, setGroupDescription] = useState("");
  const [message, setMessage] = useState("");
  const [invite, setInvite] = useState<Invite | null>(null);
  const [busy, setBusy] = useState(false);

  const loadConversations = useCallback(async () => {
    const response = await fetch("/api/conversations", { cache: "no-store" });
    if (!response.ok) throw new Error(await readError(response));
    const body = await response.json();
    setChats(body.conversations ?? []);
  }, []);

  useEffect(() => {
    if (sessionPending) return;
    if (!session) {
      window.location.assign("/sign-in");
      return;
    }
    let active = true;
    loadConversations()
      .catch((error) => notifyRef.current(error instanceof Error ? error.message : "Unable to load chats."))
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, [session, sessionPending, loadConversations]);

  useEffect(() => {
    if (!session || !selectedId) {
      setMessages([]);
      return;
    }
    let active = true;
    const loadMessages = async () => {
      try {
        const response = await fetch(`/api/conversations/${selectedId}/messages`, { cache: "no-store" });
        if (!response.ok) throw new Error(await readError(response));
        const body = await response.json();
        if (active) setMessages(body.messages ?? []);
      } catch (error) {
        if (active) notifyRef.current(error instanceof Error ? error.message : "Unable to load messages.");
      }
    };
    void loadMessages();
    const timer = window.setInterval(loadMessages, 3500);
    return () => { active = false; window.clearInterval(timer); };
  }, [session, selectedId]);

  useEffect(() => {
    if (modal !== "direct" || directQuery.trim().length < 2) {
      setUserResults([]);
      setSearchingUsers(false);
      return;
    }
    let active = true;
    setSearchingUsers(true);
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/users/search?q=${encodeURIComponent(directQuery.trim())}`, { cache: "no-store" });
        if (!response.ok) throw new Error(await readError(response));
        const body = await response.json();
        if (active) setUserResults(body.users ?? []);
      } catch {
        if (active) setUserResults([]);
      } finally {
        if (active) setSearchingUsers(false);
      }
    }, 250);
    return () => { active = false; window.clearTimeout(timer); };
  }, [modal, directQuery]);

  const filteredChats = useMemo(() => chats
    .filter((chat) => filter === "all" || (filter === "direct" ? chat.type === "DIRECT" : chat.type === "GROUP"))
    .filter((chat) => {
      const displayName = chat.type === "GROUP" ? chat.title ?? "Untitled group" : chat.members.find((member) => member.userId !== session?.user.id)?.user.name ?? "Direct chat";
      return `${displayName} ${chat.description ?? ""} ${chat.members.map((member) => member.user.name).join(" ")}`.toLowerCase().includes(search.toLowerCase());
    }), [chats, filter, search, session?.user.id]);

  const selected = chats.find((chat) => chat.id === selectedId) ?? null;
  const selectedName = selected
    ? selected.type === "GROUP"
      ? selected.title ?? "Untitled group"
      : selected.members.find((member) => member.userId !== session?.user.id)?.user.name ?? "Direct chat"
    : "";

  async function createDirect(user: UserResult) {
    setBusy(true);
    try {
      const response = await fetch("/api/conversations", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "direct", recipientUserId: user.id }),
      });
      if (!response.ok) throw new Error(await readError(response));
      const body = await response.json();
      await loadConversations();
      setSelectedId(body.conversation.id);
      setModal(null);
      setDirectQuery("");
      notify("Direct conversation opened.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Unable to create this chat.");
    } finally {
      setBusy(false);
    }
  }

  async function createGroup() {
    if (!groupName.trim()) return;
    setBusy(true);
    try {
      const response = await fetch("/api/conversations", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "group", name: groupName.trim(), description: groupDescription.trim() }),
      });
      if (!response.ok) throw new Error(await readError(response));
      const body = await response.json();
      await loadConversations();
      setSelectedId(body.conversation.id);
      setGroupName("");
      setGroupDescription("");
      setModal(null);
      const inviteResponse = await fetch(`/api/groups/${body.conversation.id}/invites`, { method: "POST" });
      if (inviteResponse.ok) {
        const inviteBody = await inviteResponse.json();
        setInvite(inviteBody.invite);
      }
      notify("Your group has been created.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Unable to create this group.");
    } finally {
      setBusy(false);
    }
  }

  async function generateInvite() {
    if (!selected) return;
    try {
      const response = await fetch(`/api/groups/${selected.id}/invites`, { method: "POST" });
      if (!response.ok) throw new Error(await readError(response));
      const body = await response.json();
      setInvite(body.invite);
      await navigator.clipboard.writeText(body.invite.url);
      notify("A secure group invitation link was created and copied.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Unable to create an invitation link.");
    }
  }

  async function revokeInvite() {
    if (!selected || !invite) return;
    try {
      const response = await fetch(`/api/groups/${selected.id}/invites`, {
        method: "DELETE", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteId: invite.id }),
      });
      if (!response.ok) throw new Error(await readError(response));
      setInvite(null);
      notify("Invitation link revoked.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Unable to revoke this invitation.");
    }
  }

  async function copyInvite() {
    if (!invite) return;
    try {
      await navigator.clipboard.writeText(invite.url);
      notify("Invitation link copied.");
    } catch {
      notify("Select the invitation link and copy it manually.");
    }
  }

  async function sendMessage() {
    if (!selected || !message.trim()) return;
    const content = message.trim();
    setMessage("");
    try {
      const response = await fetch(`/api/conversations/${selected.id}/messages`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      if (!response.ok) throw new Error(await readError(response));
      const body = await response.json();
      setMessages((current) => [...current, body.message]);
      await loadConversations();
    } catch (error) {
      setMessage(content);
      notify(error instanceof Error ? error.message : "Message could not be sent.");
    }
  }

  async function signOut() {
    await authClient.signOut();
    window.location.assign("/sign-in");
  }

  if (sessionPending || !loaded) {
    return <section className="chats-page"><div className="chat-loading"><span className="welcome-orbit"><MessagesSquare size={22}/></span><p>Opening your conversations…</p></div></section>;
  }
  if (!session) return <section className="chats-page"><div className="chat-loading"><p>Redirecting to sign in…</p></div></section>;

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
              const last = chat.messages[0];
              const name = chat.type === "GROUP" ? chat.title ?? "Untitled group" : chat.members.find((member) => member.userId !== session.user.id)?.user.name ?? "Direct chat";
              return <button key={chat.id} className={selectedId === chat.id ? "chat-list-item selected" : "chat-list-item"} onClick={() => { setSelectedId(chat.id); setInvite(null); }}>
                <span className={chat.type === "GROUP" ? "chat-avatar group-avatar" : "chat-avatar"}>{chat.type === "GROUP" ? <Users size={19}/> : name.slice(0, 1).toUpperCase()}</span>
                <span className="chat-list-copy"><b>{name}</b><small>{last?.content ?? (chat.type === "GROUP" ? `${chat.members.length} members · Group` : "Start a conversation")}</small></span>
                <span className="chat-list-meta">{last ? new Date(last.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}</span>
              </button>;
            })}
            {filteredChats.length === 0 && <div className="chat-empty-list"><MessagesSquare size={22}/><b>No conversations yet</b><span>Start a direct chat or create a group to bring everyone together.</span></div>}
          </div>
          <div className="chat-list-foot"><ShieldCheck size={14}/> Signed in as {session.user.name}<button onClick={signOut} aria-label="Sign out"><LogOut size={13}/> Sign out</button></div>
        </aside>

        <section className="chat-conversation">
          {selected ? <>
            <header className="conversation-header">
              <button className="chat-back-button" onClick={() => setSelectedId(null)} aria-label="Back to chats"><ArrowLeft size={17}/></button>
              <span className={selected.type === "GROUP" ? "chat-avatar group-avatar" : "chat-avatar"}>{selected.type === "GROUP" ? <Users size={19}/> : selectedName.slice(0, 1).toUpperCase()}</span>
              <div className="conversation-title"><b>{selectedName}</b><small>{selected.type === "GROUP" ? `${selected.members.length} members · Group chat` : "Direct conversation"}</small></div>
              {selected.type === "GROUP" && <button className="chat-secondary-button invite-header-button" onClick={generateInvite}><Link2 size={15}/> Invite</button>}
              <button className="chat-icon-action" aria-label="More chat options" onClick={() => notify("Group management controls are coming next.")}><MoreHorizontal size={19}/></button>
            </header>
            {selected.type === "GROUP" && <div className="group-info-strip"><div><b>{selectedName}</b><span>{selected.description || "A private space for shared moments."}</span></div><button onClick={generateInvite}>Create invite link <ArrowUpRight size={13}/></button></div>}
            <div className="message-history">
              {messages.length === 0 ? <div className="conversation-welcome"><span className="welcome-orbit"><MessageCircle size={22}/></span><span className="eyebrow">A LITTLE SPACE FOR YOU</span><h2>{selected.type === "GROUP" ? "Bring the conversation together." : "Every good conversation starts somewhere."}</h2><p>{selected.type === "GROUP" ? "Share the invite link with your people and start planning your next moment." : "Send a first message to get this conversation going."}</p></div> : messages.map((item) => <div key={item.id} className={item.sender.id === session.user.id ? "message-row mine" : "message-row"}><div className="message-bubble">{item.content}<small>{item.sender.name} · {new Date(item.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small></div></div>)}
            </div>
            <form className="message-composer" onSubmit={(event) => { event.preventDefault(); void sendMessage(); }}><input value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Write a message..." aria-label="Write a message" maxLength={4000}/><button type="submit" disabled={!message.trim()} aria-label="Send message"><Send size={17}/></button></form>
          </> : <div className="chat-welcome-panel"><span className="welcome-orbit"><MessagesSquare size={24}/></span><span className="eyebrow">LUMO CHATS</span><h2>Make room for <em>conversation.</em></h2><p>Choose a conversation or create a new space for the people you want to keep close.</p><div className="welcome-actions"><button className="chat-secondary-button" onClick={() => setModal("direct")}><MessageCircle size={15}/> Start a chat</button><button className="chat-primary-button" onClick={() => setModal("group")}><Users size={15}/> Create a group</button></div></div>}
        </section>
      </div>

      {invite && <div className="invite-card"><div className="invite-card-icon"><Link2 size={17}/></div><div className="invite-card-copy"><b>Secure group invitation created</b><span>Expires {new Date(invite.expiresAt).toLocaleString()} · Up to {invite.maxUses} joins</span><input readOnly value={invite.url} onFocus={(event) => event.currentTarget.select()} aria-label="Generated group invitation link"/></div><button className="chat-primary-button" onClick={() => void copyInvite()}><Copy size={14}/> Copy link</button><button className="chat-secondary-button invite-revoke-button" onClick={() => void revokeInvite()}>Revoke</button><button className="chat-icon-action" aria-label="Dismiss invitation link" onClick={() => setInvite(null)}><X size={16}/></button></div>}

      {modal && <div className="chat-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
        <section className="chat-modal" role="dialog" aria-modal="true" aria-labelledby="chat-modal-title">
          <div className="chat-modal-top"><span className="eyebrow">{modal === "group" ? "CREATE A SHARED SPACE" : "START A CONVERSATION"}</span><button className="chat-icon-action" onClick={() => setModal(null)} aria-label="Close"><X size={18}/></button></div>
          <span className="chat-modal-symbol">{modal === "group" ? <Users size={21}/> : <MessageCircle size={21}/>}</span>
          <h2 id="chat-modal-title">{modal === "group" ? "Bring your people together." : "Start with one person."}</h2>
          <p>{modal === "group" ? "Give your group a name and a little context. Invite others with a private link." : "Search LUMO members by name, username or email address."}</p>
          {modal === "group" ? <form onSubmit={(event) => { event.preventDefault(); void createGroup(); }}>
            <label htmlFor="group-name">GROUP NAME</label><input id="group-name" value={groupName} onChange={(event) => setGroupName(event.target.value)} placeholder="e.g. The weekend crew" maxLength={48} required autoFocus/>
            <label htmlFor="group-description">DESCRIPTION</label><textarea id="group-description" value={groupDescription} onChange={(event) => setGroupDescription(event.target.value)} placeholder="What brings this group together?" rows={3} maxLength={180}/>
            <div className="chat-modal-note"><ShieldCheck size={14}/> Only signed-in members can access this group.</div>
            <button className="chat-primary-button modal-submit" type="submit" disabled={busy}><Users size={15}/> {busy ? "Creating…" : "Create group"} <ArrowUpRight size={14}/></button>
          </form> : <div className="direct-search-flow">
            <label htmlFor="direct-search">FIND A PERSON</label><div className="direct-search-input"><Search size={15}/><input id="direct-search" value={directQuery} onChange={(event) => setDirectQuery(event.target.value)} placeholder="Search name, username or email" autoFocus/></div>
            <div className="user-search-results">
              {searchingUsers && <span className="user-search-hint">Searching LUMO members…</span>}
              {!searchingUsers && directQuery.trim().length >= 2 && userResults.length === 0 && <span className="user-search-hint">No matching members found.</span>}
              {userResults.map((user) => <button type="button" key={user.id} className="user-search-result" disabled={busy} onClick={() => void createDirect(user)}><span className="chat-avatar">{user.image ? <img src={user.image} alt=""/> : user.name.slice(0,1).toUpperCase()}</span><span><b>{user.name}</b><small>{user.username ? `@${user.username}` : "LUMO member"}</small></span><ArrowUpRight size={15}/></button>)}
            </div>
            <div className="chat-modal-note"><ShieldCheck size={14}/> Direct chats are available only between registered LUMO accounts.</div>
          </div>}
        </section>
      </div>}
    </section>
  );
}
