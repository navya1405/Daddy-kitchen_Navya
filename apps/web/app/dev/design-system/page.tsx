"use client";

import * as React from "react";
import Link from "next/link";
import {
  ChevronRight,
  Search,
  ShoppingBag,
  Check,
  X,
  Info,
  AlertTriangle,
} from "lucide-react";

// UI Components
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";

// Shared Components
import {
  PriceDisplay,
  DiscountBadge,
  RatingBadge,
  RatingStars,
  DeliveryEstimate,
  DeliveryFeeBadge,
  QuantityStepper,
  AddToCartButton,
  EmptyState,
  KitchenCard,
  MenuItemCard,
} from "@/components/shared";

export default function DesignSystemPage() {
  const [quantity, setQuantity] = React.useState(0);
  const [menuQuantity, setMenuQuantity] = React.useState(0);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-2 text-sm">
            <Link
              href="/dev"
              className="text-muted-foreground hover:text-foreground"
            >
              Dev
            </Link>
            <ChevronRight className="size-4 text-muted-foreground" />
            <span className="font-medium">Design System</span>
          </div>
          <Badge variant="secondary">v2 - Clean</Badge>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12">
        {/* Hero */}
        <section className="mb-16">
          <p className="mb-2 text-sm font-medium text-primary">Design System</p>
          <h1 className="mb-4">Daddy&apos;s Kitchen</h1>
          <p className="max-w-xl text-lg text-muted-foreground">
            Clean, confident. Plus Jakarta Sans throughout. Blue primary with
            sage green accents.
          </p>
        </section>

        {/* Color Palette */}
        <Section
          title="Colors"
          description="Blue primary with sage green accents."
        >
          <div className="space-y-6">
            <div>
              <h4 className="mb-3 text-sm font-medium text-muted-foreground">
                Primary & Accent
              </h4>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <ColorSwatch
                  name="Primary"
                  value="#2563eb"
                  className="bg-primary"
                  light
                />
                <ColorSwatch
                  name="Accent"
                  value="#4d7c0f"
                  className="bg-accent"
                  light
                />
                <ColorSwatch
                  name="Destructive"
                  value="#dc2626"
                  className="bg-destructive"
                  light
                />
                <ColorSwatch
                  name="Muted"
                  value="#78716c"
                  className="bg-muted-foreground"
                  light
                />
              </div>
            </div>

            <div>
              <h4 className="mb-3 text-sm font-medium text-muted-foreground">
                Surfaces
              </h4>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <ColorSwatch
                  name="Background"
                  value="#fafaf9"
                  className="bg-background border"
                />
                <ColorSwatch
                  name="Card"
                  value="#ffffff"
                  className="bg-card border"
                />
                <ColorSwatch
                  name="Warm"
                  value="#eff6ff"
                  className="bg-[#eff6ff]"
                />
                <ColorSwatch
                  name="Cool"
                  value="#f0fdf4"
                  className="bg-[#f0fdf4]"
                />
                <ColorSwatch
                  name="Border"
                  value="#e7e5e4"
                  className="bg-border"
                />
              </div>
            </div>
          </div>
        </Section>

        <Separator className="my-12" />

        {/* Typography */}
        <Section
          title="Typography"
          description="Plus Jakarta Sans for everything. Weight creates hierarchy."
        >
          <div className="grid gap-8 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Headings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <h1>Heading 1</h1>
                <h2>Heading 2</h2>
                <h3>Heading 3</h3>
                <h4>Heading 4</h4>
                <h5>Heading 5</h5>
                <h6>Heading 6</h6>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Body Text</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-lg">
                  Large text for introductions and emphasis.
                </p>
                <p>Regular body text for paragraphs and general content.</p>
                <p className="text-sm">Small text for secondary information.</p>
                <p className="text-xs text-muted-foreground">
                  Caption text for metadata and timestamps.
                </p>
                <p className="text-sm font-medium text-primary">
                  Accent text for links and highlights.
                </p>
              </CardContent>
            </Card>
          </div>
        </Section>

        <Separator className="my-12" />

        {/* Buttons */}
        <Section
          title="Buttons"
          description="Clear hierarchy through color and weight."
        >
          <div className="space-y-6">
            <div>
              <h4 className="mb-3 text-sm font-medium text-muted-foreground">
                Variants
              </h4>
              <div className="flex flex-wrap gap-3">
                <Button>Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="destructive">Destructive</Button>
                <Button variant="link">Link</Button>
              </div>
            </div>

            <div>
              <h4 className="mb-3 text-sm font-medium text-muted-foreground">
                Sizes
              </h4>
              <div className="flex flex-wrap items-center gap-3">
                <Button size="lg">Large</Button>
                <Button>Default</Button>
                <Button size="sm">Small</Button>
                <Button size="icon">
                  <Search className="size-4" />
                </Button>
              </div>
            </div>

            <div>
              <h4 className="mb-3 text-sm font-medium text-muted-foreground">
                States
              </h4>
              <div className="flex flex-wrap gap-3">
                <Button>Normal</Button>
                <Button disabled>Disabled</Button>
              </div>
            </div>
          </div>
        </Section>

        <Separator className="my-12" />

        {/* Form Elements */}
        <Section
          title="Form Elements"
          description="Clean inputs with clear focus states."
        >
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Text Inputs</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input id="name" placeholder="Enter your name" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="search">Search</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="search"
                      className="pl-10"
                      placeholder="Search..."
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="message">Message</Label>
                  <Textarea id="message" placeholder="Type here..." />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Selections</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-3">
                  <Label>Checkboxes</Label>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Checkbox id="veg" defaultChecked />
                      <label htmlFor="veg" className="text-sm">
                        Vegetarian only
                      </label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Checkbox id="spicy" />
                      <label htmlFor="spicy" className="text-sm">
                        Extra spicy
                      </label>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <Label>Radio Group</Label>
                  <RadioGroup defaultValue="delivery">
                    <div className="flex items-center gap-2">
                      <RadioGroupItem value="delivery" id="delivery" />
                      <label htmlFor="delivery" className="text-sm">
                        Delivery
                      </label>
                    </div>
                    <div className="flex items-center gap-2">
                      <RadioGroupItem value="pickup" id="pickup" />
                      <label htmlFor="pickup" className="text-sm">
                        Pickup
                      </label>
                    </div>
                  </RadioGroup>
                </div>

                <div className="flex items-center justify-between">
                  <Label htmlFor="notifications">Notifications</Label>
                  <Switch id="notifications" defaultChecked />
                </div>
              </CardContent>
            </Card>
          </div>
        </Section>

        <Separator className="my-12" />

        {/* Badges */}
        <Section
          title="Badges & Chips"
          description="Status indicators and metadata."
        >
          <div className="space-y-6">
            <div>
              <h4 className="mb-3 text-sm font-medium text-muted-foreground">
                Standard Badges
              </h4>
              <div className="flex flex-wrap gap-2">
                <Badge>Default</Badge>
                <Badge variant="secondary">Secondary</Badge>
                <Badge variant="outline">Outline</Badge>
                <Badge variant="destructive">Destructive</Badge>
              </div>
            </div>

            <div>
              <h4 className="mb-3 text-sm font-medium text-muted-foreground">
                Custom Badges
              </h4>
              <div className="flex flex-wrap gap-3">
                <RatingBadge rating={4.5} reviewCount={128} />
                <DeliveryEstimate minTime={25} maxTime={35} />
                <DeliveryFeeBadge fee={0} />
                <DeliveryFeeBadge fee={4900} />
                <DiscountBadge percentage={20} />
              </div>
            </div>

            <div>
              <h4 className="mb-3 text-sm font-medium text-muted-foreground">
                Rating Stars
              </h4>
              <div className="flex flex-wrap items-center gap-6">
                <div className="flex items-center gap-2">
                  <RatingStars rating={5} />
                  <span className="text-sm">5.0</span>
                </div>
                <div className="flex items-center gap-2">
                  <RatingStars rating={4.5} />
                  <span className="text-sm">4.5</span>
                </div>
                <div className="flex items-center gap-2">
                  <RatingStars rating={3.7} />
                  <span className="text-sm">3.7</span>
                </div>
              </div>
            </div>
          </div>
        </Section>

        <Separator className="my-12" />

        {/* Alerts */}
        <Section title="Alerts" description="Feedback and status messages.">
          <div className="grid gap-4 lg:grid-cols-2">
            <Alert>
              <Info className="size-4" />
              <AlertTitle>Information</AlertTitle>
              <AlertDescription>
                Your order will be ready in 25-30 minutes.
              </AlertDescription>
            </Alert>

            <Alert className="border-accent/50 bg-accent/5">
              <Check className="size-4 text-accent" />
              <AlertTitle>Success</AlertTitle>
              <AlertDescription>Your order has been placed!</AlertDescription>
            </Alert>

            <Alert className="border-warning/50 bg-warning/5">
              <AlertTriangle className="size-4 text-warning" />
              <AlertTitle>Warning</AlertTitle>
              <AlertDescription>Some items are running low.</AlertDescription>
            </Alert>

            <Alert variant="destructive">
              <X className="size-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>
                Payment failed. Please try again.
              </AlertDescription>
            </Alert>
          </div>

          <div className="mt-6">
            <h4 className="mb-3 text-sm font-medium text-muted-foreground">
              Progress
            </h4>
            <div className="max-w-md space-y-2">
              <div className="flex justify-between text-sm">
                <span>Order progress</span>
                <span>75%</span>
              </div>
              <Progress value={75} />
            </div>
          </div>
        </Section>

        <Separator className="my-12" />

        {/* Price & Quantity */}
        <Section
          title="Price & Quantity"
          description="Cart interaction components."
        >
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Price Display</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    Regular:
                  </span>
                  <PriceDisplay price={29900} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    With discount:
                  </span>
                  <PriceDisplay price={24900} originalPrice={29900} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Large:</span>
                  <PriceDisplay price={49900} size="lg" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Quantity Stepper</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    Add to cart:
                  </span>
                  {quantity > 0 ? (
                    <QuantityStepper
                      value={quantity}
                      onChange={setQuantity}
                      showDeleteAtOne
                    />
                  ) : (
                    <AddToCartButton onAdd={() => setQuantity(1)} />
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Small:</span>
                  <QuantityStepper value={2} onChange={() => {}} size="sm" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Large:</span>
                  <QuantityStepper value={1} onChange={() => {}} size="lg" />
                </div>
              </CardContent>
            </Card>
          </div>
        </Section>

        <Separator className="my-12" />

        {/* Avatars & Skeletons */}
        <Section
          title="Avatars & Loading"
          description="User representation and loading states."
        >
          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <h4 className="mb-3 text-sm font-medium text-muted-foreground">
                Avatars
              </h4>
              <div className="flex items-center gap-3">
                <Avatar className="size-8">
                  <AvatarFallback>JD</AvatarFallback>
                </Avatar>
                <Avatar className="size-10">
                  <AvatarFallback>AB</AvatarFallback>
                </Avatar>
                <Avatar className="size-12">
                  <AvatarFallback>DK</AvatarFallback>
                </Avatar>
                <Avatar className="size-14">
                  <AvatarImage src="https://github.com/shadcn.png" />
                  <AvatarFallback>CN</AvatarFallback>
                </Avatar>
              </div>
            </div>

            <div>
              <h4 className="mb-3 text-sm font-medium text-muted-foreground">
                Skeletons
              </h4>
              <div className="flex items-center gap-3">
                <Skeleton className="size-12 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
            </div>
          </div>
        </Section>

        <Separator className="my-12" />

        {/* Kitchen Cards */}
        <Section
          title="Kitchen Cards"
          description="Restaurant/outlet display components."
        >
          <Tabs defaultValue="default">
            <TabsList className="mb-4">
              <TabsTrigger value="default">Default</TabsTrigger>
              <TabsTrigger value="compact">Compact</TabsTrigger>
              <TabsTrigger value="horizontal">Horizontal</TabsTrigger>
            </TabsList>

            <TabsContent value="default">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <KitchenCard
                  id="1"
                  code="biryani-house"
                  name="Biryani House"
                  cuisines={["Biryani", "North Indian", "Mughlai"]}
                  rating={4.5}
                  reviewCount={234}
                  minDeliveryTime={25}
                  maxDeliveryTime={35}
                  deliveryFee={0}
                  isPromoted
                />
                <KitchenCard
                  id="2"
                  code="pizza-paradise"
                  name="Pizza Paradise"
                  cuisines={["Pizza", "Italian", "Pasta"]}
                  rating={4.2}
                  reviewCount={156}
                  minDeliveryTime={30}
                  maxDeliveryTime={40}
                  deliveryFee={4900}
                />
                <KitchenCard
                  id="3"
                  code="dosa-corner"
                  name="Dosa Corner"
                  cuisines={["South Indian", "Dosa", "Idli"]}
                  rating={4.7}
                  reviewCount={89}
                  isOpen={false}
                />
              </div>
            </TabsContent>

            <TabsContent value="compact">
              <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
                <KitchenCard
                  id="1"
                  code="biryani-house"
                  name="Biryani House"
                  cuisines={["Biryani"]}
                  variant="compact"
                />
                <KitchenCard
                  id="2"
                  code="pizza-paradise"
                  name="Pizza Paradise"
                  cuisines={["Pizza"]}
                  variant="compact"
                />
                <KitchenCard
                  id="3"
                  code="dosa-corner"
                  name="Dosa Corner"
                  cuisines={["South Indian"]}
                  variant="compact"
                />
                <KitchenCard
                  id="4"
                  code="burger-joint"
                  name="Burger Joint"
                  cuisines={["Burgers"]}
                  variant="compact"
                />
              </div>
            </TabsContent>

            <TabsContent value="horizontal">
              <div className="max-w-xl space-y-3">
                <KitchenCard
                  id="1"
                  code="biryani-house"
                  name="Biryani House"
                  cuisines={["Biryani", "North Indian"]}
                  rating={4.5}
                  variant="horizontal"
                />
                <KitchenCard
                  id="2"
                  code="pizza-paradise"
                  name="Pizza Paradise"
                  cuisines={["Pizza", "Italian"]}
                  rating={4.2}
                  variant="horizontal"
                />
              </div>
            </TabsContent>
          </Tabs>
        </Section>

        <Separator className="my-12" />

        {/* Menu Items */}
        <Section
          title="Menu Items"
          description="Food item cards with cart integration."
        >
          <Tabs defaultValue="horizontal">
            <TabsList className="mb-4">
              <TabsTrigger value="horizontal">Horizontal</TabsTrigger>
              <TabsTrigger value="default">Grid</TabsTrigger>
              <TabsTrigger value="compact">Compact</TabsTrigger>
            </TabsList>

            <TabsContent value="horizontal">
              <div className="max-w-2xl space-y-3">
                <MenuItemCard
                  id="1"
                  name="Chicken Biryani"
                  description="Aromatic basmati rice with tender chicken, slow-cooked with authentic spices"
                  price={29900}
                  originalPrice={34900}
                  isVeg={false}
                  rating={4.5}
                  isBestseller
                  quantity={menuQuantity}
                  onQuantityChange={setMenuQuantity}
                  variant="horizontal"
                />
                <MenuItemCard
                  id="2"
                  name="Paneer Butter Masala"
                  description="Soft paneer in rich, creamy tomato gravy"
                  price={24900}
                  isVeg
                  rating={4.3}
                  variant="horizontal"
                />
              </div>
            </TabsContent>

            <TabsContent value="default">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <MenuItemCard
                  id="1"
                  name="Chicken Biryani"
                  description="Aromatic rice with chicken"
                  price={29900}
                  isVeg={false}
                  isBestseller
                />
                <MenuItemCard
                  id="2"
                  name="Paneer Tikka"
                  description="Grilled cottage cheese"
                  price={22900}
                  originalPrice={27900}
                  isVeg
                />
                <MenuItemCard
                  id="3"
                  name="Mutton Rogan Josh"
                  description="Kashmiri mutton curry"
                  price={34900}
                  isVeg={false}
                  rating={4.7}
                />
                <MenuItemCard
                  id="4"
                  name="Dal Makhani"
                  description="Creamy black lentils"
                  price={19900}
                  isVeg
                  isBestseller
                />
              </div>
            </TabsContent>

            <TabsContent value="compact">
              <div className="max-w-md space-y-2">
                <MenuItemCard
                  id="1"
                  name="Chicken Biryani"
                  price={29900}
                  isVeg={false}
                  variant="compact"
                />
                <MenuItemCard
                  id="2"
                  name="Paneer Butter Masala"
                  price={24900}
                  isVeg
                  variant="compact"
                />
                <MenuItemCard
                  id="3"
                  name="Veg Fried Rice"
                  price={17900}
                  isVeg
                  variant="compact"
                />
              </div>
            </TabsContent>
          </Tabs>
        </Section>

        <Separator className="my-12" />

        {/* Empty States */}
        <Section
          title="Empty States"
          description="Placeholder content for empty views."
        >
          <Tabs defaultValue="default">
            <TabsList className="mb-4">
              <TabsTrigger value="default">Default</TabsTrigger>
              <TabsTrigger value="card">Card</TabsTrigger>
              <TabsTrigger value="compact">Compact</TabsTrigger>
            </TabsList>

            <TabsContent value="default">
              <EmptyState
                icon={ShoppingBag}
                title="Your cart is empty"
                description="Start browsing our kitchens to add items."
                action={{ label: "Browse Kitchens", onClick: () => {} }}
              />
            </TabsContent>

            <TabsContent value="card">
              <div className="mx-auto max-w-md">
                <EmptyState
                  icon={Search}
                  title="No results found"
                  description="Try a different search term."
                  action={{ label: "Clear Search", onClick: () => {} }}
                  variant="card"
                />
              </div>
            </TabsContent>

            <TabsContent value="compact">
              <Card className="mx-auto max-w-md">
                <EmptyState
                  icon={ShoppingBag}
                  title="No items yet"
                  action={{ label: "Add Items", onClick: () => {} }}
                  variant="compact"
                />
              </Card>
            </TabsContent>
          </Tabs>
        </Section>
      </main>
    </div>
  );
}

// Helper Components

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-6">
        <h2 className="text-xl">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}

function ColorSwatch({
  name,
  value,
  className,
  light = false,
}: {
  name: string;
  value: string;
  className?: string;
  light?: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-lg border">
      <div className={`h-12 ${className}`} />
      <div className="bg-card px-3 py-2">
        <p className="text-sm font-medium">{name}</p>
        <p className="text-xs text-muted-foreground">{value}</p>
      </div>
    </div>
  );
}
