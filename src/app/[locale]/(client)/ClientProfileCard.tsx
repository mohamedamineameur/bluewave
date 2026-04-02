"use client";

import { useEffect, useState } from "react";

import { Button } from "@/ui/components/Button";

type Profile = {
  email: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
};

export function ClientProfileCard() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/client/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => setProfile(json))
      .catch(() => setError("Unable to load profile."));
  }, []);

  async function save() {
    if (!profile) return;
    setSaving(true);
    setError(null);
    const response = await fetch("/api/client/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        firstName: profile.firstName,
        lastName: profile.lastName,
        phone: profile.phone,
      }),
    });
    setSaving(false);
    if (!response.ok) {
      setError("Unable to save profile.");
    }
  }

  return (
    <div className="mt-10 rounded-2xl border border-foreground/10 p-5">
      <h2 className="text-lg font-semibold tracking-tight">Profile</h2>
      {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
      {!profile ? (
        <p className="mt-2 text-sm text-foreground/70">Loading...</p>
      ) : (
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <input
            value={profile.firstName ?? ""}
            onChange={(e) => setProfile((prev) => (prev ? { ...prev, firstName: e.target.value || null } : prev))}
            placeholder="First name"
            className="h-10 rounded-lg border border-foreground/15 bg-background px-3"
          />
          <input
            value={profile.lastName ?? ""}
            onChange={(e) => setProfile((prev) => (prev ? { ...prev, lastName: e.target.value || null } : prev))}
            placeholder="Last name"
            className="h-10 rounded-lg border border-foreground/15 bg-background px-3"
          />
          <input
            value={profile.phone ?? ""}
            onChange={(e) => setProfile((prev) => (prev ? { ...prev, phone: e.target.value || null } : prev))}
            placeholder="Phone"
            className="h-10 rounded-lg border border-foreground/15 bg-background px-3"
          />
          <input
            value={profile.email}
            disabled
            className="h-10 rounded-lg border border-foreground/10 bg-foreground/[0.03] px-3 text-foreground/60 md:col-span-2"
          />
          <Button onClick={save} disabled={saving}>
            {saving ? "Saving..." : "Save profile"}
          </Button>
        </div>
      )}
    </div>
  );
}

