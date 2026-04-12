import * as React from "react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

type PublicPageShellProps = React.ComponentProps<"main">;

function PublicPageShell({ className, ...props }: PublicPageShellProps) {
  return <main className={cn("public-page-shell", className)} {...props} />;
}

type PublicHeroProps = {
  badges?: React.ReactNode;
  eyebrow: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
  aside?: React.ReactNode;
};

function PublicHero({
  badges,
  eyebrow,
  title,
  description,
  actions,
  aside,
}: PublicHeroProps) {
  return (
    <section className="public-section-card grid gap-5 px-5 py-6 md:grid-cols-[1.08fr_0.92fr] md:px-8 md:py-8 lg:px-10 lg:py-10">
      <div className="grid gap-4">
        {badges ? <div className="public-chip-row">{badges}</div> : null}

        <div className="grid gap-3">
          <p className="editorial-label">{eyebrow}</p>
          <h1 className="max-w-3xl text-4xl leading-[0.92] sm:text-5xl md:text-6xl">
            {title}
          </h1>
          <p className="max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8">
            {description}
          </p>
        </div>

        {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
      </div>

      {aside}
    </section>
  );
}

type PublicDetailCardProps = {
  eyebrow: string;
  title: string;
  items: Array<{
    label: string;
    value: React.ReactNode;
  }>;
  className?: string;
};

function PublicDetailCard({
  eyebrow,
  title,
  items,
  className,
}: PublicDetailCardProps) {
  return (
    <Card
      className={cn(
        "warm-panel rounded-[1.75rem] px-4 py-4 sm:px-5 sm:py-5",
        className,
      )}
    >
      <CardHeader className="gap-3 border-b border-b-border pb-4">
        <p className="editorial-label">{eyebrow}</p>
        <CardTitle className="text-2xl">{title}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-0 px-0 py-0">
        {items.map((item) => (
          <div
            key={item.label}
            className="border-b border-b-border py-3 last:border-b-0"
          >
            <p className="editorial-label">{item.label}</p>
            <div className="mt-1 text-base text-foreground">{item.value}</div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

type PublicSectionHeaderProps = {
  eyebrow: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
};

function PublicSectionHeader({
  eyebrow,
  title,
  description,
  action,
}: PublicSectionHeaderProps) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="grid gap-2">
        <p className="editorial-label">{eyebrow}</p>
        <h2 className="text-3xl leading-[0.95] sm:text-4xl">{title}</h2>
        {description ? (
          <p className="max-w-2xl text-sm leading-7 text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

type PublicFeatureCardProps = {
  eyebrow?: string;
  title: string;
  description: string;
  action?: React.ReactNode;
  badge?: React.ReactNode;
  className?: string;
};

function PublicFeatureCard({
  eyebrow = "Feature",
  title,
  description,
  action,
  badge,
  className,
}: PublicFeatureCardProps) {
  return (
    <Card
      className={cn(
        "home-shell rounded-[1.75rem] px-5 py-6 md:px-6",
        className,
      )}
    >
      <CardHeader className="gap-3 px-0 pb-0">
        {badge ? <div className="public-chip-row">{badge}</div> : null}
        <p className="editorial-label">{eyebrow}</p>
        <CardTitle className="text-3xl leading-[0.95]">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      {action ? (
        <CardContent className="px-0 pt-5">{action}</CardContent>
      ) : null}
    </Card>
  );
}

type PublicInfoPillProps = {
  children: React.ReactNode;
  variant?: React.ComponentProps<typeof Badge>["variant"];
};

function PublicInfoPill({
  children,
  variant = "default",
}: PublicInfoPillProps) {
  return <Badge variant={variant}>{children}</Badge>;
}

export {
  PublicDetailCard,
  PublicFeatureCard,
  PublicHero,
  PublicInfoPill,
  PublicPageShell,
  PublicSectionHeader,
};
