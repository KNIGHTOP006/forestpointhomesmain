"use client";

import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { site } from "@/content/site";
import { auth, db } from "@/lib/firebase";
import Caretaker from "./Caretaker";
import Owner from "./Owner";

type Session = { state: "loading" | "out" } | { state: "in"; email: string; role?: string } | { state: "failed"; email: string; message: string };

const code = (e: unknown) => (e as { code?: string }).code ?? "unknown error";

/** Decides which screen to show. This is only for convenience: firestore.rules is what protects the data. */
export default function Portal({ photos }: { photos: Record<string, string> }) {
  const [session, setSession] = useState<Session>({ state: "loading" });
  const [error, setError] = useState("");

  useEffect(
    () =>
      onAuthStateChanged(auth, async (user) => {
        if (!user?.email) return setSession({ state: "out" });
        const email = user.email;
        setSession({ state: "loading" });
        let next: Session;
        try {
          next = { state: "in", email, role: (await getDoc(doc(db, "users", email))).data()?.role };
        } catch (e) {
          next = {
            state: "failed",
            email,
            message: code(e) === "permission-denied" ? "The database refused the request. Check that firestore.rules is published in Firebase." : `Could not reach the database. Check your internet and try again. (${code(e)})`,
          };
        }
        if (auth.currentUser?.uid === user.uid) setSession(next); // ignore a late answer for someone who has signed out
      }),
    [],
  );

  async function signIn() {
    setError("");
    const google = new GoogleAuthProvider();
    google.setCustomParameters({ prompt: "select_account" }); // lets someone who used the wrong account pick another
    try {
      await signInWithPopup(auth, google);
    } catch (e) {
      const c = code(e);
      if (c === "auth/popup-closed-by-user" || c === "auth/cancelled-popup-request") return;
      setError(
        c === "auth/popup-blocked" ? "Your browser blocked the Google window. Allow pop-ups for this site and try again."
        : c === "auth/unauthorized-domain" ? `Add ${location.hostname} in Firebase: Authentication, Settings, Authorized domains.`
        : c === "auth/operation-not-allowed" ? "Turn on Google in Firebase: Authentication, Sign-in method."
        : `Sign-in did not work. Please try again. (${c})`,
      );
    }
  }

  if (session.state === "in" && session.role === "owner") return <Owner photos={photos} email={session.email} onSignOut={() => signOut(auth)} />;
  if (session.state === "in" && session.role === "caretaker") return <Caretaker email={session.email} onSignOut={() => signOut(auth)} />;

  return (
    <main id="main" tabIndex={-1} className="pad-x mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 py-12 outline-none">
      <p className="eyebrow text-label">{site.name}</p>
      {session.state === "loading" && <p role="status">Loading…</p>}
      {session.state === "out" && (
        <>
          <h1 className="font-display text-4xl">Admin portal</h1>
          <p className="text-ink-soft">For the owner and caretaker only.</p>
          <button type="button" onClick={signIn} className="btn bg-forest text-mud">Sign in with Google</button>
          <p role="alert" className="text-laterite">{error}</p>
        </>
      )}
      {(session.state === "in" || session.state === "failed") && (
        <>
          {session.state === "failed" ? (
            <p role="alert">{session.message}</p>
          ) : (
            <>
              <h1 className="font-display text-4xl">No access</h1>
              <p className="text-ink-soft">This Google account is not on the list. Ask the owner to add it, or sign out and use another account.</p>
            </>
          )}
          <p className="text-ink-soft">Signed in as <span className="break-all">{session.email}</span></p>
          <button type="button" onClick={() => signOut(auth)} className="btn border border-forest text-forest">Sign out</button>
        </>
      )}
    </main>
  );
}
