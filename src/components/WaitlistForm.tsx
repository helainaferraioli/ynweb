"use client";

import { useState } from "react";

type State = "closed" | "open" | "sending" | "done";

export default function WaitlistForm({ category, name }: { category: string; name: string }) {
  const [state, setState] = useState<State>("closed");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState<string | null>(null);

  const buttonClass =
    "inline-flex w-fit shrink-0 text-xs font-bold tracking-widest uppercase px-5 py-3 text-white bg-[#971B2E] transition-all duration-200 hover:bg-[#6f1322] hover:-translate-y-0.5 hover:shadow-[0_3px_0_#FFB81C] disabled:opacity-50 disabled:translate-y-0 disabled:shadow-none";

  if (state === "done") {
    return (
      <p className="font-serif text-base" style={{ color: "#1a0a0e" }}>
        You&apos;re on the list. We&apos;ll email you when {name} land.
      </p>
    );
  }

  if (state === "closed") {
    return (
      <button
        type="button"
        onClick={() => setState("open")}
        className={buttonClass}
      >
        Join the waitlist
      </button>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    setError(null);
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, category, website }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong. Please try again.");
      setState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setState("open");
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <label htmlFor={`waitlist-${category}`} className="sr-only">
          Email
        </label>
        <input
          id={`waitlist-${category}`}
          type="email"
          required
          autoFocus
          placeholder="Your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="min-w-0 flex-1 px-4 py-3 font-serif text-sm outline-none border bg-white"
          style={{ borderColor: "#c4a882", color: "#1a0a0e" }}
        />
        <button
          type="submit"
          disabled={state === "sending"}
          className={buttonClass}
        >
          {state === "sending" ? "Joining…" : "Join"}
        </button>
      </div>
      {/* Honeypot for bots — hidden from people and screen readers */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="hidden"
      />
      {error && (
        <p className="font-serif text-sm" style={{ color: "#971B2E" }}>
          {error}
        </p>
      )}
    </form>
  );
}
