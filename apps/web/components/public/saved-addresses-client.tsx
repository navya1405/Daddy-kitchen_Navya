"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, Check, Home, MapPin, Pencil, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { type SavedAddress, usePreferencesStore } from "@/stores/user-preferences";

function uid() {
  return `addr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function SavedAddressesClient() {
  const savedAddresses = usePreferencesStore((s) => s.savedAddresses);
  const selectedAddress = usePreferencesStore((s) => s.selectedAddress);
  const setSelectedAddress = usePreferencesStore((s) => s.setSelectedAddress);
  const addSavedAddress = usePreferencesStore((s) => s.addSavedAddress);
  const updateSavedAddress = usePreferencesStore((s) => s.updateSavedAddress);
  const removeSavedAddress = usePreferencesStore((s) => s.removeSavedAddress);

  const [draft, setDraft] = useState({
    label: "",
    address: "",
    landmark: "",
  });

  const [editingId, setEditingId] = useState<string | null>(null);

  const sorted = useMemo(
    () => [...savedAddresses].sort((a, b) => a.label.localeCompare(b.label)),
    [savedAddresses],
  );

  function resetDraft() {
    setDraft({ label: "", address: "", landmark: "" });
    setEditingId(null);
  }

  function onSubmitLocal(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.label.trim() || !draft.address.trim()) return;

    const entry: SavedAddress = {
      id: editingId ?? uid(),
      label: draft.label.trim(),
      address: draft.address.trim(),
      landmark: draft.landmark.trim() || undefined,
    };

    if (editingId) {
      updateSavedAddress(entry);
    } else {
      addSavedAddress(entry);
      setSelectedAddress(entry);
    }
    resetDraft();
  }

  function startEdit(a: SavedAddress) {
    setEditingId(a.id);
    setDraft({
      label: a.label,
      address: a.address,
      landmark: a.landmark ?? "",
    });
  }

  return (
    <div className="mx-auto w-full max-w-lg px-4 pb-28 pt-4 sm:px-6 sm:pt-8">
      <Link
        href="/account"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" strokeWidth={2.25} />
        Profile
      </Link>

      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">Saved addresses</h1>
        <p className="text-sm text-stone-600">
          Addresses stay on this device until you sign in and we sync delivery locations.
        </p>
      </div>

      <section className="mt-8 space-y-3">
        {sorted.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-primary-200 bg-primary-50/40 px-4 py-12 text-center">
            <MapPin className="mx-auto size-10 text-primary-400" strokeWidth={1.5} />
            <p className="mt-3 text-sm font-semibold text-stone-900">No saved addresses yet</p>
            <p className="mt-1 text-xs text-stone-600">
              Add home, office, or a friend&apos;s gate — tap one to use it at checkout.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {sorted.map((a) => {
              const active = selectedAddress?.id === a.id;
              return (
                <li
                  key={a.id}
                  className={cn(
                    "rounded-2xl border bg-card px-4 py-3.5 shadow-sm transition-colors",
                    active
                      ? "border-primary ring-1 ring-primary/25"
                      : "border-primary-100",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        "mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl ring-1",
                        active
                          ? "bg-primary text-primary-foreground ring-primary"
                          : "bg-primary-100 text-primary-600 ring-primary-200",
                      )}
                    >
                      <Home className="size-[1.125rem]" strokeWidth={2.25} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-stone-900">{a.label}</p>
                      <p className="mt-1 text-[0.8125rem] leading-snug text-stone-700">{a.address}</p>
                      {a.landmark ? (
                        <p className="mt-1 text-xs text-stone-500">Near {a.landmark}</p>
                      ) : null}
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant={active ? "default" : "outline"}
                      size="sm"
                      className="h-9 rounded-full text-xs font-bold"
                      onClick={() => setSelectedAddress(active ? null : a)}
                    >
                      {active ? (
                        <>
                          <Check className="size-3.5" strokeWidth={2.25} /> Delivery here
                        </>
                      ) : (
                        "Use for delivery"
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-9 rounded-full text-xs font-semibold"
                      onClick={() => startEdit(a)}
                    >
                      <Pencil className="size-3.5" strokeWidth={2.25} />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-9 rounded-full text-xs font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => removeSavedAddress(a.id)}
                    >
                      <Trash2 className="size-3.5" strokeWidth={2.25} />
                      Remove
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <form
        onSubmit={onSubmitLocal}
        className="mt-8 space-y-4 rounded-2xl border border-primary-200 bg-card p-4 shadow-sm sm:p-5"
      >
        <div className="flex items-center gap-2">
          <Plus className="size-5 text-primary" strokeWidth={2} />
          <h2 className="text-base font-bold text-stone-900">
            {editingId ? "Edit address" : "Add address"}
          </h2>
        </div>
        <div className="space-y-2">
          <Label htmlFor="addr-label">Label</Label>
          <Input
            id="addr-label"
            placeholder="Home, Office, Mum’s flat…"
            value={draft.label}
            onChange={(e) => setDraft((d) => ({ ...d, label: e.target.value }))}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="addr-line">Full address</Label>
          <Input
            id="addr-line"
            placeholder="House / flat, street, area, postcode"
            value={draft.address}
            onChange={(e) => setDraft((d) => ({ ...d, address: e.target.value }))}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="addr-landmark">Landmark (optional)</Label>
          <Input
            id="addr-landmark"
            placeholder="Opposite the park gates…"
            value={draft.landmark}
            onChange={(e) => setDraft((d) => ({ ...d, landmark: e.target.value }))}
          />
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <Button type="submit" className="rounded-full font-bold">
            {editingId ? "Save changes" : "Save address"}
          </Button>
          {editingId ? (
            <Button type="button" variant="ghost" className="rounded-full" onClick={resetDraft}>
              Cancel
            </Button>
          ) : null}
        </div>
      </form>
    </div>
  );
}
