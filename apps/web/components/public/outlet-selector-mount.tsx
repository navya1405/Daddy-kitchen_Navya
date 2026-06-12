"use client";

import { usePathname, useRouter } from "next/navigation";
import type { PublicOutletMetadataDto } from "@repo/shared";

import { OutletSelectorDialog } from "@/components/public/outlet-selector-dialog";
import { useOutletSelectorStore } from "@/stores/outlet-selector";

type OutletSelectorMountProps = {
  initialOutlets?: PublicOutletMetadataDto[];
};

export function OutletSelectorMount({
  initialOutlets = [],
}: OutletSelectorMountProps) {
  const router = useRouter();
  const pathname = usePathname();
  const open = useOutletSelectorStore((s) => s.open);
  const setOpen = useOutletSelectorStore((s) => s.setOpen);
  const closeDialog = useOutletSelectorStore((s) => s.closeDialog);
  const startWithManualAddress = useOutletSelectorStore(
    (s) => s.startWithManualAddress,
  );

  function handleSelected(code: string) {
    closeDialog();
    // When the user is on an outlet-bound URL, replace the path so the new
    // selection is reflected. Everywhere else (home, search, account, etc.) we
    // just refresh — pages read the persisted outlet from the cookie.
    if (pathname?.startsWith("/outlets/")) {
      const remainder = pathname.split("/").slice(3).join("/");
      const target = remainder
        ? `/outlets/${code}/${remainder}`
        : `/outlets/${code}`;
      router.push(target);
      return;
    }
    router.refresh();
  }

  return (
    <OutletSelectorDialog
      open={open}
      onOpenChange={setOpen}
      onSelected={handleSelected}
      startWithManualAddress={startWithManualAddress}
      initialOutlets={initialOutlets}
    />
  );
}
