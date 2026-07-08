"use client";

import { Banknote, CreditCard, HandCoins, Wallet } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  normalizeOutletPaymentSettings,
  type Market,
  type OutletPaymentSettings,
} from "@repo/shared";

import { Shimmer } from "@/components/shared/skeletons/shimmer-block";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  useAdminPaymentSettings,
  useUpdateAdminPaymentSettings,
} from "@/hooks/admin/use-payment-settings";
import { getErrorMessage } from "@/lib/error";

type PaymentSettingsManagerProps = {
  market: Market;
  outletCode: string | null;
};

type MethodKey = keyof OutletPaymentSettings;

type MethodCardConfig = {
  key: MethodKey;
  title: string;
  description: string;
  icon: typeof CreditCard;
};

const METHOD_CARDS: ReadonlyArray<MethodCardConfig> = [
  {
    key: "online",
    title: "Online payment",
    description:
      "Card and wallet payments taken up front. Applies to both delivery and pickup.",
    icon: CreditCard,
  },
  {
    key: "cod",
    title: "Cash on delivery",
    description:
      "Delivery customers pay the driver on handoff. Higher risk of unpaid orders.",
    icon: Banknote,
  },
  {
    key: "payAtPickup",
    title: "Pay at pickup",
    description:
      "Takeaway customers pay when they collect. Higher risk of uncollected orders.",
    icon: HandCoins,
  },
];

function PaymentSettingsCardsShimmer() {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {METHOD_CARDS.map((config) => (
        <Card key={config.key}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Shimmer className="size-4 rounded-md" />
              <Shimmer className="h-5 w-32" />
            </CardTitle>
            <Shimmer className="h-3 w-full max-w-sm" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-1.5">
                <Shimmer className="h-4 w-36" />
                <Shimmer className="h-3 w-48" />
              </div>
              <Shimmer className="h-6 w-11 rounded-full" />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-1.5">
                <Shimmer className="h-4 w-32" />
                <Shimmer className="h-3 w-44" />
              </div>
              <Shimmer className="h-6 w-11 rounded-full" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/** Deep clone so edits never mutate the cached query object. */
function cloneSettings(settings: OutletPaymentSettings): OutletPaymentSettings {
  return {
    online: { ...settings.online },
    cod: { ...settings.cod },
    payAtPickup: { ...settings.payAtPickup },
  };
}

function settingsEqual(a: OutletPaymentSettings, b: OutletPaymentSettings) {
  return (["online", "cod", "payAtPickup"] as const).every(
    (key) =>
      a[key].enabled === b[key].enabled &&
      a[key].guestsEnabled === b[key].guestsEnabled,
  );
}

export function PaymentSettingsManager({
  market,
  outletCode,
}: PaymentSettingsManagerProps) {
  const settingsQuery = useAdminPaymentSettings(market);
  const updateSettings = useUpdateAdminPaymentSettings(market);

  const savedSettings = useMemo(
    () =>
      settingsQuery.data ??
      normalizeOutletPaymentSettings(undefined),
    [settingsQuery.data],
  );
  const [draft, setDraft] = useState<OutletPaymentSettings>(() =>
    cloneSettings(savedSettings),
  );

  // Re-seed the editable draft whenever fresh server data arrives (initial load
  // or after a save), but keep local edits between refetches.
  useEffect(() => {
    if (settingsQuery.data) {
      setDraft(cloneSettings(settingsQuery.data));
    }
  }, [settingsQuery.data]);

  const isDirty = !settingsEqual(draft, savedSettings);

  function setMethod(
    key: MethodKey,
    patch: Partial<OutletPaymentSettings[MethodKey]>,
  ) {
    setDraft((current) => {
      const nextMethod = { ...current[key], ...patch };
      // Guest permission can never exceed method permission.
      if (!nextMethod.enabled) {
        nextMethod.guestsEnabled = false;
      }
      return { ...current, [key]: nextMethod };
    });
  }

  async function handleSave() {
    try {
      await updateSettings.mutateAsync(draft);
      toast.success("Payment settings saved.");
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Couldn't save payment settings."),
      );
    }
  }

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
          Admin Console
        </p>
        <h1 className="text-2xl font-semibold text-foreground">
          Payment Settings
        </h1>
        <p className="text-sm text-muted-foreground">
          Choose which payment methods customers can use at checkout for your
          assigned outlet. Toggle each method for signed-in and guest customers
          separately.
        </p>
      </header>

      {settingsQuery.isPending ? (
        <PaymentSettingsCardsShimmer />
      ) : settingsQuery.isError ? (
        <PageStatusPanel
          title="Couldn't load payment settings"
          description={
            settingsQuery.error instanceof Error
              ? settingsQuery.error.message
              : "We couldn't fetch payment settings right now."
          }
          actions={
            <Button variant="outline" onClick={() => settingsQuery.refetch()}>
              Try again
            </Button>
          }
        />
      ) : !outletCode ? (
        <PageStatusPanel
          title="No outlet assigned"
          description="You need an assigned outlet to manage payment settings. Ask a super admin to grant outlet access."
        />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            {METHOD_CARDS.map((config) => {
              const method = draft[config.key];
              const Icon = config.icon;

              return (
                <Card key={config.key}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Icon className="size-4 text-primary" />
                      {config.title}
                    </CardTitle>
                    <CardDescription>{config.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <Label
                          htmlFor={`${config.key}-enabled`}
                          className="text-sm font-medium"
                        >
                          Signed-in customers
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          Allow this method for logged-in accounts.
                        </p>
                      </div>
                      <Switch
                        id={`${config.key}-enabled`}
                        checked={method.enabled}
                        onCheckedChange={(checked) =>
                          setMethod(config.key, { enabled: checked })
                        }
                      />
                    </div>

                    <div
                      className={`flex items-center justify-between gap-3 transition-opacity ${
                        method.enabled ? "" : "opacity-50"
                      }`}
                    >
                      <div className="space-y-0.5">
                        <Label
                          htmlFor={`${config.key}-guests`}
                          className="text-sm font-medium"
                        >
                          Guest customers
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          Allow this method without signing in.
                        </p>
                      </div>
                      <Switch
                        id={`${config.key}-guests`}
                        checked={method.guestsEnabled}
                        disabled={!method.enabled}
                        onCheckedChange={(checked) =>
                          setMethod(config.key, { guestsEnabled: checked })
                        }
                      />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              onClick={handleSave}
              disabled={!isDirty || updateSettings.isPending}
            >
              <Wallet className="size-4" />
              {updateSettings.isPending ? "Saving..." : "Save changes"}
            </Button>
            {isDirty ? (
              <Button
                variant="outline"
                onClick={() => setDraft(cloneSettings(savedSettings))}
                disabled={updateSettings.isPending}
              >
                Discard
              </Button>
            ) : (
              <p className="text-xs text-muted-foreground">
                All changes saved.
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
}
