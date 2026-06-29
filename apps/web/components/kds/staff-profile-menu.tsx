"use client";

import { useRouter } from "next/navigation";
import { startTransition, useState } from "react";
import { LogOut } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth-client";
import { useKdsSession } from "@/lib/kds/kds-outlet";

/**
 * Profile + logout menu shared by the kitchen, counter, and delivery shells.
 * Reads the signed-in staff member and their assigned outlet from
 * `KdsSessionProvider`.
 */
export function StaffProfileMenu() {
  const session = useKdsSession();
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);

  const name = session?.userName?.trim() || "Staff member";
  const initial = name.charAt(0).toUpperCase() || "S";

  async function handleLogout() {
    setIsBusy(true);
    await authClient.signOut();
    startTransition(() => {
      router.refresh();
    });
    setIsBusy(false);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="rounded-full ring-offset-background transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          aria-label="Profile and account menu"
        >
          <Avatar className="size-9">
            <AvatarFallback className="bg-primary text-sm font-bold text-primary-foreground">
              {initial}
            </AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <div className="px-2 py-1.5">
          <p className="truncate text-sm font-bold text-foreground">{name}</p>
          {session?.outlet ? (
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {session.outlet.name} · {session.outlet.code}
              {session.outlet.city ? ` · ${session.outlet.city}` : ""}
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-muted-foreground">
              No outlet assigned
            </p>
          )}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          disabled={isBusy}
          onSelect={(event) => {
            event.preventDefault();
            void handleLogout();
          }}
        >
          <LogOut className="size-4" />
          {isBusy ? "Logging out…" : "Logout"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
