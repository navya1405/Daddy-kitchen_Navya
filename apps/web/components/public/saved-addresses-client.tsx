"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type {
  AccountSavedAddressCreateRequest,
  AccountSavedAddressDto,
  AccountSavedAddressUpdateRequest,
} from "@repo/shared";
import { ArrowLeft, Check, Home, MapPin, Pencil, Trash2 } from "lucide-react";

import { DeliveryAddressFormFields } from "@/components/shared/delivery-address-form-fields";
import { FieldError, fieldErrorInputClass } from "@/components/shared/field-error";
import { CardListSkeleton } from "@/components/shared/skeletons/card-list-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  useAccountSavedAddresses,
  useCreateAccountSavedAddress,
  useDeleteAccountSavedAddress,
  useUpdateAccountSavedAddress,
} from "@/hooks/account/use-saved-addresses";
import { useAuth } from "@/hooks/use-auth";
import {
  emptyAccountAddressDraft,
  validateAccountAddressDraft,
  type AccountAddressDraft,
  type AccountAddressFieldErrors,
} from "@/lib/account-address-validation";
import {
  EMPTY_DELIVERY_ADDRESS_DRAFT,
  validateDeliveryAddressDraftFields,
  type DeliveryAddressDraft,
  type DeliveryAddressFieldErrors,
} from "@/lib/delivery-address-draft";
import { clearFieldError, FIELD_LIMITS } from "@/lib/form-validation";
import { formatPostalCodeInput } from "@/lib/postal-code";
import { cn } from "@/lib/utils";
import { useRuntime } from "@/providers/runtime-provider";
import {
  type SavedAddress,
  usePreferencesStore,
} from "@/stores/user-preferences";

const EMPTY_SAVED_ADDRESSES: SavedAddress[] = [];

function uid() {
  return `addr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

function defaultCountryCode(market: "UK" | "IN") {
  return market === "UK" ? "GB" : "IN";
}

function nullable(value: string) {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function addressToDraft(address: AccountSavedAddressDto): AccountAddressDraft {
  return {
    label: address.label,
    recipientName: address.recipientName,
    phone: address.phone ?? "",
    addressLine1: address.addressLine1,
    addressLine2: address.addressLine2 ?? "",
    locality: address.locality ?? "",
    city: address.city ?? "",
    state: address.state ?? "",
    countryCode: address.countryCode,
    postalCode: address.postalCode,
    deliveryInstructions: address.deliveryInstructions ?? "",
    isDefault: address.isDefault,
  };
}

function draftToRequest(
  draft: AccountAddressDraft,
  market: "UK" | "IN",
): AccountSavedAddressCreateRequest | AccountSavedAddressUpdateRequest {
  return {
    label: draft.label.trim(),
    recipientName: draft.recipientName.trim(),
    phone: nullable(draft.phone),
    addressLine1: draft.addressLine1.trim(),
    addressLine2: nullable(draft.addressLine2),
    locality: nullable(draft.locality),
    city: nullable(draft.city),
    state: nullable(draft.state),
    countryCode: draft.countryCode.trim().toUpperCase(),
    postalCode: formatPostalCodeInput(draft.postalCode, market).trim(),
    deliveryInstructions: nullable(draft.deliveryInstructions),
    isDefault: draft.isDefault,
  };
}

function formatAccountAddress(address: AccountSavedAddressDto) {
  return [
    address.addressLine1,
    address.addressLine2,
    address.locality,
    address.city,
    address.state,
    address.postalCode,
  ]
    .filter(Boolean)
    .join(", ");
}

function AccountAddressFormFields({
  draft,
  disabled,
  editing,
  market,
  onChange,
  errors = {},
  onFieldChange,
}: {
  draft: AccountAddressDraft;
  disabled: boolean;
  editing: boolean;
  market: "UK" | "IN";
  onChange: (draft: AccountAddressDraft) => void;
  errors?: AccountAddressFieldErrors;
  onFieldChange?: (field: keyof AccountAddressDraft) => void;
}) {
  const update = (field: keyof AccountAddressDraft, value: string | boolean) => {
    onChange({ ...draft, [field]: value });
    onFieldChange?.(field);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <MapPin className="size-5 text-primary" strokeWidth={2} aria-hidden />
        <h2 className="text-base font-bold text-foreground">
          {editing ? "Edit address" : "Add address"}
        </h2>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label
            htmlFor="account-address-label"
            className={errors.label ? "text-destructive" : undefined}
          >
            Label
          </Label>
          <Input
            id="account-address-label"
            value={draft.label}
            onChange={(event) => update("label", event.target.value)}
            placeholder="Home, Office, Parents"
            autoComplete="off"
            disabled={disabled}
            maxLength={FIELD_LIMITS.addressLabel}
            aria-invalid={Boolean(errors.label)}
            className={fieldErrorInputClass(Boolean(errors.label))}
          />
          <FieldError message={errors.label} />
        </div>
        <div className="space-y-2">
          <Label
            htmlFor="account-address-recipient"
            className={errors.recipientName ? "text-destructive" : undefined}
          >
            Recipient name
          </Label>
          <Input
            id="account-address-recipient"
            value={draft.recipientName}
            onChange={(event) => update("recipientName", event.target.value)}
            placeholder="Full name"
            autoComplete="name"
            disabled={disabled}
            maxLength={FIELD_LIMITS.personName}
            aria-invalid={Boolean(errors.recipientName)}
            className={fieldErrorInputClass(Boolean(errors.recipientName))}
          />
          <FieldError message={errors.recipientName} />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label
            htmlFor="account-address-line1"
            className={errors.addressLine1 ? "text-destructive" : undefined}
          >
            Address line 1
          </Label>
          <Input
            id="account-address-line1"
            value={draft.addressLine1}
            onChange={(event) => update("addressLine1", event.target.value)}
            placeholder="House, flat, street"
            autoComplete="address-line1"
            disabled={disabled}
            maxLength={FIELD_LIMITS.addressLine1}
            aria-invalid={Boolean(errors.addressLine1)}
            className={fieldErrorInputClass(Boolean(errors.addressLine1))}
          />
          <FieldError message={errors.addressLine1} />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label
            htmlFor="account-address-line2"
            className={errors.addressLine2 ? "text-destructive" : undefined}
          >
            Address line 2
          </Label>
          <Input
            id="account-address-line2"
            value={draft.addressLine2}
            onChange={(event) => update("addressLine2", event.target.value)}
            placeholder="Apartment, building, landmark"
            autoComplete="address-line2"
            disabled={disabled}
            maxLength={FIELD_LIMITS.addressLine2}
            aria-invalid={Boolean(errors.addressLine2)}
            className={fieldErrorInputClass(Boolean(errors.addressLine2))}
          />
          <FieldError message={errors.addressLine2} />
        </div>
        <div className="space-y-2">
          <Label
            htmlFor="account-address-locality"
            className={errors.locality ? "text-destructive" : undefined}
          >
            Locality
          </Label>
          <Input
            id="account-address-locality"
            value={draft.locality}
            onChange={(event) => update("locality", event.target.value)}
            placeholder="Area or neighbourhood"
            autoComplete="address-level3"
            disabled={disabled}
            maxLength={FIELD_LIMITS.locality}
            aria-invalid={Boolean(errors.locality)}
            className={fieldErrorInputClass(Boolean(errors.locality))}
          />
          <FieldError message={errors.locality} />
        </div>
        <div className="space-y-2">
          <Label
            htmlFor="account-address-city"
            className={errors.city ? "text-destructive" : undefined}
          >
            City
          </Label>
          <Input
            id="account-address-city"
            value={draft.city}
            onChange={(event) => update("city", event.target.value)}
            placeholder="City"
            autoComplete="address-level2"
            disabled={disabled}
            maxLength={FIELD_LIMITS.city}
            aria-invalid={Boolean(errors.city)}
            className={fieldErrorInputClass(Boolean(errors.city))}
          />
          <FieldError message={errors.city} />
        </div>
        <div className="space-y-2">
          <Label
            htmlFor="account-address-state"
            className={errors.state ? "text-destructive" : undefined}
          >
            State / county
          </Label>
          <Input
            id="account-address-state"
            value={draft.state}
            onChange={(event) => update("state", event.target.value)}
            placeholder="State or county"
            autoComplete="address-level1"
            disabled={disabled}
            maxLength={FIELD_LIMITS.state}
            aria-invalid={Boolean(errors.state)}
            className={fieldErrorInputClass(Boolean(errors.state))}
          />
          <FieldError message={errors.state} />
        </div>
        <div className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3">
          <div className="space-y-2">
            <Label
              htmlFor="account-address-country"
              className={errors.countryCode ? "text-destructive" : undefined}
            >
              Country
            </Label>
            <Input
              id="account-address-country"
              value={draft.countryCode}
              onChange={(event) => update("countryCode", event.target.value)}
              placeholder="IN"
              autoComplete="country"
              maxLength={FIELD_LIMITS.countryCode}
              disabled={disabled}
              aria-invalid={Boolean(errors.countryCode)}
              className={fieldErrorInputClass(Boolean(errors.countryCode))}
            />
            <FieldError message={errors.countryCode} />
          </div>
          <div className="space-y-2">
            <Label
              htmlFor="account-address-postal"
              className={errors.postalCode ? "text-destructive" : undefined}
            >
              Postal code
            </Label>
            <Input
              id="account-address-postal"
              value={draft.postalCode}
              onChange={(event) =>
                update(
                  "postalCode",
                  formatPostalCodeInput(event.target.value, market),
                )
              }
              placeholder="Postcode or pincode"
              autoComplete="postal-code"
              disabled={disabled}
              maxLength={FIELD_LIMITS.postalCode}
              aria-invalid={Boolean(errors.postalCode)}
              className={fieldErrorInputClass(Boolean(errors.postalCode))}
            />
            <FieldError message={errors.postalCode} />
          </div>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label
            htmlFor="account-address-phone"
            className={errors.phone ? "text-destructive" : undefined}
          >
            Phone
          </Label>
          <Input
            id="account-address-phone"
            type="tel"
            value={draft.phone}
            onChange={(event) => update("phone", event.target.value)}
            placeholder="Delivery contact number"
            autoComplete="tel"
            disabled={disabled}
            maxLength={FIELD_LIMITS.phone}
            aria-invalid={Boolean(errors.phone)}
            className={fieldErrorInputClass(Boolean(errors.phone))}
          />
          <FieldError message={errors.phone} />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label
            htmlFor="account-address-instructions"
            className={
              errors.deliveryInstructions ? "text-destructive" : undefined
            }
          >
            Delivery instructions
          </Label>
          <Textarea
            id="account-address-instructions"
            value={draft.deliveryInstructions}
            onChange={(event) =>
              update("deliveryInstructions", event.target.value)
            }
            placeholder="Gate code, parking notes, or handoff instructions"
            rows={3}
            disabled={disabled}
            maxLength={FIELD_LIMITS.deliveryInstructions}
            aria-invalid={Boolean(errors.deliveryInstructions)}
            className={fieldErrorInputClass(Boolean(errors.deliveryInstructions))}
          />
          <FieldError message={errors.deliveryInstructions} />
        </div>
      </div>

      <label className="flex items-start gap-3 rounded-2xl border border-primary-100 bg-primary/5 px-4 py-3 text-sm">
        <Checkbox
          checked={draft.isDefault}
          disabled={disabled}
          onCheckedChange={(checked) =>
            onChange({ ...draft, isDefault: checked === true })
          }
          className="mt-0.5"
        />
        <span>
          <span className="block font-semibold text-foreground">
            Make this my default delivery address
          </span>
          <span className="mt-0.5 block text-muted-foreground">
            Checkout will preselect the default address when you are signed in.
          </span>
        </span>
      </label>
    </div>
  );
}

export function SavedAddressesClient() {
  const { market } = useRuntime();
  const { isAuthenticated, isPending: authPending } = useAuth();

  if (authPending) {
    return (
      <AddressPageShell>
        <CardListSkeleton count={3} height="h-24" className="mt-8" />
      </AddressPageShell>
    );
  }

  if (!isAuthenticated) {
    return <GuestSavedAddresses />;
  }

  return <AccountSavedAddresses market={market} />;
}

function AddressPageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-28 pt-4 sm:px-6 sm:pt-8">
      <Link
        href="/account"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" strokeWidth={2.25} />
        Profile
      </Link>

      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Saved addresses
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage delivery spots for faster checkout.
        </p>
      </div>

      {children}
    </div>
  );
}

function AccountSavedAddresses({ market }: { market: "UK" | "IN" }) {
  const addressesQuery = useAccountSavedAddresses({ market });
  const createAddress = useCreateAccountSavedAddress(market);
  const updateAddress = useUpdateAccountSavedAddress(market);
  const deleteAddress = useDeleteAccountSavedAddress(market);
  const [draft, setDraft] = useState<AccountAddressDraft>(() =>
    emptyAccountAddressDraft(market),
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<AccountAddressFieldErrors>({});
  const addresses = addressesQuery.data?.addresses ?? [];
  const isMutating =
    createAddress.isPending ||
    updateAddress.isPending ||
    deleteAddress.isPending;
  const mutationError =
    createAddress.error?.message ??
    updateAddress.error?.message ??
    deleteAddress.error?.message ??
    null;

  function resetDraft() {
    setDraft(emptyAccountAddressDraft(market));
    setEditingId(null);
    setFieldErrors({});
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();

    const nextErrors = validateAccountAddressDraft(draft);
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload = draftToRequest(draft, market);
    if (editingId) {
      await updateAddress.mutateAsync({ id: editingId, data: payload });
    } else {
      await createAddress.mutateAsync(
        payload as AccountSavedAddressCreateRequest,
      );
    }

    resetDraft();
  }

  function startEdit(address: AccountSavedAddressDto) {
    setEditingId(address.id);
    setDraft(addressToDraft(address));
  }

  async function setDefault(address: AccountSavedAddressDto) {
    if (address.isDefault || isMutating) return;
    await updateAddress.mutateAsync({
      id: address.id,
      data: draftToRequest(
        { ...addressToDraft(address), isDefault: true },
        market,
      ),
    });
  }

  return (
    <AddressPageShell>
      <section className="mt-8 space-y-3">
        {addressesQuery.isLoading ? (
          <CardListSkeleton count={3} height="h-24" />
        ) : addressesQuery.isError ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-6 text-sm text-destructive">
            {addressesQuery.error.message ||
              "We could not load saved addresses."}
          </div>
        ) : addresses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-primary-200 bg-primary-50/40 px-4 py-12 text-center">
            <MapPin
              className="mx-auto size-10 text-primary-400"
              strokeWidth={1.5}
            />
            <p className="mt-3 text-sm font-semibold text-foreground">
              No saved addresses yet
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Add one below and mark it as default if you use it most often.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {addresses.map((address) => (
              <li
                key={address.id}
                className={cn(
                  "rounded-2xl border bg-card px-4 py-3.5 shadow-sm transition-colors",
                  address.isDefault
                    ? "border-primary ring-1 ring-primary/25"
                    : "border-primary-100",
                )}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      "mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl ring-1",
                      address.isDefault
                        ? "bg-primary text-primary-foreground ring-primary"
                        : "bg-primary-100 text-primary-600 ring-primary-200",
                    )}
                  >
                    <Home className="size-[1.125rem]" strokeWidth={2.25} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-foreground">
                        {address.label}
                      </p>
                      {address.isDefault ? (
                        <Badge
                          variant="outline"
                          className="rounded-full border-primary-100 px-2 py-0.5 text-[0.65rem] uppercase tracking-[0.12em] text-primary"
                        >
                          Default
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 text-[0.8125rem] leading-snug text-muted-foreground">
                      {formatAccountAddress(address)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {address.recipientName}
                      {address.phone ? ` · ${address.phone}` : ""}
                    </p>
                    {address.deliveryInstructions ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {address.deliveryInstructions}
                      </p>
                    ) : null}
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant={address.isDefault ? "default" : "outline"}
                    size="sm"
                    className="h-9 rounded-full text-xs font-bold"
                    disabled={address.isDefault || isMutating}
                    onClick={() => setDefault(address)}
                  >
                    {address.isDefault ? (
                      <>
                        <Check className="size-3.5" strokeWidth={2.25} />{" "}
                        Default address
                      </>
                    ) : (
                      "Make default"
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-9 rounded-full text-xs font-semibold"
                    disabled={isMutating}
                    onClick={() => startEdit(address)}
                  >
                    <Pencil className="size-3.5" strokeWidth={2.25} />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-9 rounded-full text-xs font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive"
                    disabled={isMutating}
                    onClick={() => deleteAddress.mutate(address.id)}
                  >
                    <Trash2 className="size-3.5" strokeWidth={2.25} />
                    Remove
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <form
        onSubmit={onSubmit}
        className="mt-8 rounded-2xl border border-primary-200 bg-card p-4 shadow-sm sm:p-5"
      >
        <AccountAddressFormFields
          draft={draft}
          disabled={isMutating}
          editing={Boolean(editingId)}
          market={market}
          errors={fieldErrors}
          onChange={setDraft}
          onFieldChange={(field) =>
            setFieldErrors((current) => clearFieldError(current, field))
          }
        />

        {mutationError ? (
          <div className="mt-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
            {mutationError}
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-2">
          <Button
            type="submit"
            className="rounded-full font-bold"
            disabled={isMutating}
          >
            {editingId
              ? updateAddress.isPending
                ? "Saving..."
                : "Save changes"
              : createAddress.isPending
                ? "Saving..."
                : "Save address"}
          </Button>
          {editingId ? (
            <Button
              type="button"
              variant="ghost"
              className="rounded-full"
              disabled={isMutating}
              onClick={resetDraft}
            >
              Cancel
            </Button>
          ) : null}
        </div>
      </form>
    </AddressPageShell>
  );
}

function GuestSavedAddresses() {
  const savedAddresses = usePreferencesStore((s) =>
    Array.isArray(s.savedAddresses) ? s.savedAddresses : EMPTY_SAVED_ADDRESSES,
  );
  const selectedAddress = usePreferencesStore((s) => s.selectedAddress);
  const setSelectedAddress = usePreferencesStore((s) => s.setSelectedAddress);
  const addSavedAddress = usePreferencesStore((s) => s.addSavedAddress);
  const updateSavedAddress = usePreferencesStore((s) => s.updateSavedAddress);
  const removeSavedAddress = usePreferencesStore((s) => s.removeSavedAddress);

  const [draft, setDraft] = useState<DeliveryAddressDraft>(
    EMPTY_DELIVERY_ADDRESS_DRAFT,
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<DeliveryAddressFieldErrors>(
    {},
  );

  const sorted = useMemo(
    () => [...savedAddresses].sort((a, b) => a.label.localeCompare(b.label)),
    [savedAddresses],
  );

  function resetDraft() {
    setDraft(EMPTY_DELIVERY_ADDRESS_DRAFT);
    setEditingId(null);
    setFieldErrors({});
  }

  function onSubmitLocal(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors = validateDeliveryAddressDraftFields(draft);
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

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
    <AddressPageShell>
      <div className="mt-6 rounded-2xl border border-primary-100 bg-primary/5 px-4 py-3 text-sm text-muted-foreground">
        Sign in to save full delivery addresses to your account. These guest
        addresses stay on this device only.
      </div>

      <section className="mt-8 space-y-3">
        {sorted.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-primary-200 bg-primary-50/40 px-4 py-12 text-center">
            <MapPin
              className="mx-auto size-10 text-primary-400"
              strokeWidth={1.5}
            />
            <p className="mt-3 text-sm font-semibold text-foreground">
              No guest addresses yet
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
                      <p className="text-sm font-bold text-foreground">
                        {a.label}
                      </p>
                      <p className="mt-1 text-[0.8125rem] leading-snug text-muted-foreground">
                        {a.address}
                      </p>
                      {a.landmark ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Near {a.landmark}
                        </p>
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
                          <Check className="size-3.5" strokeWidth={2.25} />{" "}
                          Delivery here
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
        className="mt-8 rounded-2xl border border-primary-200 bg-card p-4 shadow-sm sm:p-5"
      >
        <DeliveryAddressFormFields
          idPrefix="saved-addr"
          value={draft}
          onChange={setDraft}
          mode={editingId ? "edit" : "add"}
          errors={fieldErrors}
          onFieldChange={(field) =>
            setFieldErrors((current) => clearFieldError(current, field))
          }
        />
        <div className="mt-6 flex flex-wrap gap-2">
          <Button type="submit" className="rounded-full font-bold text-primary-foreground">
            {editingId ? "Save changes" : "Save guest address"}
          </Button>
          {editingId ? (
            <Button
              type="button"
              variant="ghost"
              className="rounded-full"
              onClick={resetDraft}
            >
              Cancel
            </Button>
          ) : null}
        </div>
      </form>
    </AddressPageShell>
  );
}
