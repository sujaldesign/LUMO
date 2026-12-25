"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, LockKeyhole, Mail, UserRound } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export default function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const isSignUp = mode === "sign-up";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = isSignUp
        ? await authClient.signUp.email({ name: name.trim(), email: email.trim(), password })
        : await authClient.signIn.email({ email: email.trim(), password });
      if (result.error) {
        setError(result.error.message || "We couldn't complete that request.");
        return;
      }
      const returnTo = new URLSearchParams(window.location.search).get("returnTo");
      window.location.assign(returnTo?.startsWith("/") ? returnTo : "/?view=chats");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="join-page auth-page">
      <section className="join-card auth-card">
        <Link className="join-brand" href="/">LUMO</Link>
        <span className="join-mark"><LockKeyhole size={21}/></span>
        <span className="eyebrow">{isSignUp ? "MAKE YOURSELF AT HOME" : "WELCOME BACK"}</span>
        <h1>{isSignUp ? <>A place for your <em>people.</em></> : <>Good to have you <em>back.</em></>}</h1>
        <p>{isSignUp ? "Create your LUMO account to start conversations and keep your people close." : "Sign in to return to your conversations and shared spaces."}</p>
        <form className="auth-form" onSubmit={submit}>
          {isSignUp && <label><span>YOUR NAME</span><div><UserRound size={15}/><input value={name} onChange={(event) => setName(event.target.value)} placeholder="How should we call you?" autoComplete="name" maxLength={60} required/></div></label>}
          <label><span>EMAIL ADDRESS</span><div><Mail size={15}/><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" required/></div></label>
          <label><span>PASSWORD</span><div><LockKeyhole size={15}/><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isSignUp ? "At least 10 characters" : "Your password"} autoComplete={isSignUp ? "new-password" : "current-password"} minLength={isSignUp ? 10 : 1} maxLength={128} required/></div></label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="chat-primary-button auth-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : isSignUp ? "Create account" : "Sign in"} <ArrowUpRight size={15}/></button>
        </form>
        <p className="auth-switch">{isSignUp ? "Already have an account?" : "New to LUMO?"} <Link href={isSignUp ? "/sign-in" : "/sign-up"}>{isSignUp ? "Sign in" : "Create an account"}</Link></p>
        <small className="join-footnote">MOMENTS WORTH KEEPING · LUMO © 2026</small>
      </section>
    </main>
  );
}
