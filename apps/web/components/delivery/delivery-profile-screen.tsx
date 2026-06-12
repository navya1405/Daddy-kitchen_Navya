"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, LogOut } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";
import { useDeliveryProfile } from "@/hooks/delivery/use-delivery-profile";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
}

export function DeliveryProfileScreen() {
  const router = useRouter();
  const query = useDeliveryProfile();
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    setIsSigningOut(true);
    const { error } = await authClient.signOut();
    if (error) {
      setIsSigningOut(false);
      return;
    }
    router.replace("/login");
    router.refresh();
  }

  if (query.isLoading || !query.data) {
    return (
      <section className="mx-auto w-full max-w-3xl space-y-4 px-4 py-6 md:px-8">
        <Skeleton className="h-24 w-24 rounded-full" />
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </section>
    );
  }

  const profile = query.data;
  const primaryOutlet = profile.outlets[0];

  return (
    <section className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 md:px-8">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex size-20 items-center justify-center rounded-full bg-primary text-2xl font-bold text-primary-foreground">
          {getInitials(profile.name)}
        </div>
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">{profile.name}</h1>
          <Badge
            className="rounded-full px-3 py-0.5 text-xs font-semibold"
            variant={profile.isActive ? "default" : "secondary"}
          >
            {profile.isActive ? "Active" : "Inactive"}
          </Badge>
        </div>
      </div>

      <Card className="border-border">
        <CardContent className="space-y-3 p-4 text-sm">
          <Row label="Staff ID" value={profile.staffCode} />
          <Separator />
          <Row
            label="Outlet"
            value={primaryOutlet ? primaryOutlet.name : "—"}
          />
          <Separator />
          <Row label="Contact" value={profile.phone ?? "—"} />
          <Separator />
          <Row label="Email" value={profile.email} />
          <Separator />
          <Row
            label="Account Status"
            value={profile.isActive ? "Active" : "Inactive"}
          />
          <Separator />
          <Row label="Role" value="Delivery Partner" />
        </CardContent>
      </Card>

      <Button
        variant="outline"
        className="w-full border-destructive/40 text-destructive hover:bg-destructive/5 hover:text-destructive"
        size="lg"
        onClick={handleSignOut}
        disabled={isSigningOut}
      >
        {isSigningOut ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <LogOut className="size-4" />
        )}
        Log Out
      </Button>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="max-w-[60%] text-right font-semibold text-foreground">
        {value}
      </span>
    </div>
  );
}
