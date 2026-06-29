import type { SeedBrand, SeedKitchenCatalog } from "./types";

export const BRAND_SEEDS: SeedBrand[] = [
  {
    code: "bites",
    slug: "bites-kitchen",
    name: "Bites Kitchen",
    description: "Street food, wraps, and loaded snack boxes.",
    logoUrl:
      "https://images.unsplash.com/photo-1562967914-608f82629710?w=600&h=400&fit=crop&q=80",
    prepLeadTimeMinutes: 18,
  },
  {
    code: "treats",
    slug: "treat-kitchen",
    name: "Treat Kitchen",
    description: "Desserts, frozen treats, and sweet jars.",
    logoUrl:
      "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600&h=400&fit=crop&q=80",
    prepLeadTimeMinutes: 14,
  },
  {
    code: "diet-kitchen",
    slug: "diet-kitchen",
    name: "Diet Kitchen",
    description: "Lean meals, protein bowls, smoothies, and salads.",
    logoUrl:
      "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&h=400&fit=crop&q=80",
    prepLeadTimeMinutes: 16,
  },
  {
    code: "bowls-kitchen",
    slug: "bowls-kitchen",
    name: "Bowls Kitchen",
    description: "Rice bowls, noodle bowls, and hearty grain bowls.",
    logoUrl:
      "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=600&h=400&fit=crop&q=80",
    prepLeadTimeMinutes: 20,
  },
  {
    code: "weekend-kitchen",
    slug: "weekend-kitchen",
    name: "Weekend Kitchen",
    description: "Kerala specials, breakfasts, and comfort mains.",
    logoUrl:
      "https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?w=600&h=400&fit=crop&q=80",
    prepLeadTimeMinutes: 24,
  },
  {
    code: "indian-kitchen",
    slug: "indian-kitchen",
    name: "Indian Kitchen",
    description: "Curries, tandoor, breads, rice, and biryani.",
    logoUrl:
      "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600&h=400&fit=crop&q=80",
    prepLeadTimeMinutes: 22,
  },
];

export const BRAND_CATALOGS: Record<string, SeedKitchenCatalog> = {
  bites: {
    id: "bites-kitchen",
    name: "Bites Kitchen",
    slug: "bites-kitchen",
    categories: [
      {
        id: "street-bites",
        name: "Street Bites",
        slug: "street-bites",
        items: [
          {
            id: "crispy-chicken-pops",
            name: "Crispy Chicken Pops",
            description:
              "Golden fried chicken bites tossed in house spice dust, served with a cooling mint dip.",
            priceMinor: 550,
            imageUrl:
              "https://images.unsplash.com/photo-1562967914-608f82629710?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            dietaryTags: ["spicy"],
            calories: 420,
          },
          {
            id: "masala-loaded-fries",
            name: "Masala Loaded Fries",
            description:
              "Crisp fries layered with tangy sauces, pickled onions, and a dusting of chaat masala.",
            priceMinor: 620,
            imageUrl:
              "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["shareable"],
            calories: 560,
          },
          {
            id: "paneer-65-skewers",
            name: "Paneer 65 Skewers",
            description:
              "Fiery south-style paneer cubes on bamboo skewers, curry leaf oil finish.",
            priceMinor: 540,
            imageUrl:
              "https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["spicy", "high-protein"],
            calories: 380,
          },
          {
            id: "crunchy-corn-cups",
            name: "Crunchy Corn Cups",
            description:
              "Buttery sweetcorn tossed with peppers, cheese, and a hint of lime.",
            priceMinor: 380,
            imageUrl:
              "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 310,
          },
          {
            id: "chilli-garlic-wings",
            name: "Chilli Garlic Wings",
            description:
              "Six-piece chicken wings glazed in sticky chilli garlic sauce.",
            priceMinor: 640,
            imageUrl:
              "https://images.unsplash.com/photo-1527477396000-e27163b481c2?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            dietaryTags: ["spicy"],
            calories: 520,
          },
          {
            id: "veg-manchurian-dry",
            name: "Veg Manchurian Dry",
            description:
              "Indo-Chinese classic with crisp veg dumplings tossed in a glossy soy glaze.",
            priceMinor: 420,
            imageUrl:
              "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 410,
          },
        ],
      },
      {
        id: "late-night-snacks",
        name: "Late Night Snacks",
        slug: "late-night-snacks",
        items: [
          {
            id: "smoky-popcorn-chicken",
            name: "Smoky Popcorn Chicken",
            description:
              "Bite-size chicken with a pepper glaze and smoked paprika dust.",
            priceMinor: 590,
            imageUrl:
              "https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            calories: 480,
          },
          {
            id: "cheesy-jalapeno-poppers",
            name: "Cheesy Jalapeno Poppers",
            description:
              "Crumb-fried jalapenos loaded with a three-cheese filling.",
            priceMinor: 460,
            imageUrl:
              "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["spicy"],
            calories: 440,
          },
          {
            id: "bbq-sliders-duo",
            name: "BBQ Sliders Duo",
            description:
              "Two mini burger buns with smoky BBQ pulled chicken and crunchy slaw.",
            priceMinor: 520,
            imageUrl:
              "https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            calories: 540,
          },
          {
            id: "onion-rings-basket",
            name: "Onion Rings Basket",
            description: "Crunchy beer-battered onion rings with a smoky dip.",
            priceMinor: 340,
            imageUrl:
              "https://images.unsplash.com/photo-1639024471283-03518883512d?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 420,
          },
          {
            id: "chicken-shawarma-roll",
            name: "Chicken Shawarma Roll",
            description:
              "Marinated chicken, pickled veg, and garlic sauce rolled in a warm pita.",
            priceMinor: 360,
            imageUrl:
              "https://images.unsplash.com/photo-1628191011227-522c7c3f0af9?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            calories: 500,
          },
          {
            id: "cheesy-garlic-bread",
            name: "Cheesy Garlic Bread",
            description:
              "Stone-baked flatbread slathered in garlic butter and a blend of cheeses.",
            priceMinor: 320,
            imageUrl:
              "https://images.unsplash.com/photo-1573140401552-3fab0b24306f?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 380,
          },
        ],
      },
      {
        id: "loaded-wraps",
        name: "Loaded Wraps",
        slug: "loaded-wraps",
        items: [
          {
            id: "peri-peri-chicken-wrap",
            name: "Peri Peri Chicken Wrap",
            description:
              "Grilled peri-peri chicken, lettuce, and smoky mayo in a soft tortilla.",
            priceMinor: 420,
            imageUrl:
              "https://images.unsplash.com/photo-1565299585323-38174c26a4f7?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            dietaryTags: ["spicy"],
            calories: 520,
          },
          {
            id: "falafel-hummus-wrap",
            name: "Falafel Hummus Wrap",
            description:
              "Crispy falafel, creamy hummus, pickles, and greens in a whole-wheat wrap.",
            priceMinor: 380,
            imageUrl:
              "https://images.unsplash.com/photo-1542512055-b0b0a53f23a4?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["vegan"],
            calories: 450,
          },
          {
            id: "paneer-kathi-roll",
            name: "Paneer Kathi Roll",
            description:
              "Charred paneer, onions, and kachumber rolled in a flaky paratha.",
            priceMinor: 340,
            imageUrl:
              "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 490,
          },
          {
            id: "egg-double-roll",
            name: "Egg Double Roll",
            description:
              "Double egg, fried onions, and house masala in a buttery paratha.",
            priceMinor: 300,
            imageUrl:
              "https://images.unsplash.com/photo-1525351326368-efbb5cb6814d?w=320&h=320&fit=crop&q=80",
            foodType: "egg",
            calories: 430,
          },
          {
            id: "bbq-beef-tortilla",
            name: "BBQ Beef Tortilla",
            description:
              "Smoky shredded beef, jalapenos, and cheddar in a grilled tortilla.",
            priceMinor: 520,
            imageUrl:
              "https://images.unsplash.com/photo-1551782450-17144efb9c50?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            calories: 620,
          },
          {
            id: "veg-makhani-wrap",
            name: "Veg Makhani Wrap",
            description:
              "Butter-tossed veggies in a creamy makhani gravy, rolled warm.",
            priceMinor: 360,
            imageUrl:
              "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 470,
          },
        ],
      },
    ],
  },
  treats: {
    id: "treat-kitchen",
    name: "Treat Kitchen",
    slug: "treat-kitchen",
    categories: [
      {
        id: "cakes-slices",
        name: "Cakes & Slices",
        slug: "cakes-slices",
        items: [
          {
            id: "molten-chocolate-slice",
            name: "Molten Chocolate Slice",
            description:
              "Warm chocolate sponge with a gooey molten centre and vanilla cream.",
            priceMinor: 520,
            imageUrl:
              "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 480,
          },
          {
            id: "vanilla-berry-cheesecake",
            name: "Vanilla Berry Cheesecake",
            description:
              "Silky vanilla cheesecake topped with mixed berries and berry glaze.",
            priceMinor: 560,
            imageUrl:
              "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 520,
          },
          {
            id: "red-velvet-slice",
            name: "Red Velvet Slice",
            description:
              "Classic red velvet with whipped cream cheese frosting.",
            priceMinor: 480,
            imageUrl:
              "https://images.unsplash.com/photo-1586788224331-947f68671cf1?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 460,
          },
          {
            id: "tiramisu-cup",
            name: "Tiramisu Cup",
            description:
              "Coffee-soaked sponge layered with mascarpone cream and cocoa.",
            priceMinor: 540,
            imageUrl:
              "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=320&h=320&fit=crop&q=80",
            foodType: "egg",
            dietaryTags: ["contains-coffee"],
            calories: 440,
          },
          {
            id: "hazelnut-praline-gateau",
            name: "Hazelnut Praline Gateau",
            description:
              "Crunchy hazelnut praline layered with chocolate mousse.",
            priceMinor: 600,
            imageUrl:
              "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 530,
          },
          {
            id: "lemon-cheesecake-slice",
            name: "Lemon Cheesecake Slice",
            description: "Zesty baked cheesecake with a citrus curd top.",
            priceMinor: 500,
            imageUrl:
              "https://images.unsplash.com/photo-1519915028121-7d3463d20b13?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 470,
          },
        ],
      },
      {
        id: "frozen-treats",
        name: "Frozen Treats",
        slug: "frozen-treats",
        items: [
          {
            id: "salted-caramel-gelato",
            name: "Salted Caramel Gelato",
            description: "House-churned gelato with a salted caramel ribbon.",
            priceMinor: 420,
            imageUrl:
              "https://images.unsplash.com/photo-1501443762994-82bd5dace89a?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 310,
          },
          {
            id: "mango-sorbet-cup",
            name: "Mango Sorbet Cup",
            description:
              "Fresh Alphonso mango sorbet, dairy-free and naturally sweet.",
            priceMinor: 380,
            imageUrl:
              "https://images.unsplash.com/photo-1488900128323-21503983a07e?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["vegan", "dairy-free"],
            calories: 220,
          },
          {
            id: "belgian-choco-shake",
            name: "Belgian Chocolate Shake",
            description:
              "Thick cold shake blended with Belgian chocolate and vanilla ice cream.",
            priceMinor: 440,
            imageUrl:
              "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 520,
          },
          {
            id: "coffee-affogato",
            name: "Coffee Affogato",
            description: "Vanilla gelato drowned in a shot of hot espresso.",
            priceMinor: 360,
            imageUrl:
              "https://images.unsplash.com/photo-1508624217470-5ef0f947d8be?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["contains-coffee"],
            calories: 280,
          },
          {
            id: "berry-sundae",
            name: "Berry Sundae",
            description:
              "Vanilla scoops with warm berry compote and toasted almonds.",
            priceMinor: 420,
            imageUrl:
              "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 380,
          },
          {
            id: "kulfi-falooda",
            name: "Kulfi Falooda",
            description:
              "Dense kulfi with rose syrup, basil seeds, and vermicelli.",
            priceMinor: 340,
            imageUrl:
              "https://images.unsplash.com/photo-1590080875515-8a3a8dc5735e?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 350,
          },
        ],
      },
      {
        id: "sweet-jars",
        name: "Sweet Jars",
        slug: "sweet-jars",
        items: [
          {
            id: "choco-brownie-jar",
            name: "Choco Brownie Jar",
            description:
              "Layers of fudge brownie, chocolate mousse, and ganache.",
            priceMinor: 380,
            imageUrl:
              "https://images.unsplash.com/photo-1586985289906-406988974504?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 490,
          },
          {
            id: "biscoff-cream-jar",
            name: "Biscoff Cream Jar",
            description:
              "Crushed Biscoff layered with whipped mascarpone and caramel.",
            priceMinor: 420,
            imageUrl:
              "https://images.unsplash.com/photo-1617026061256-a1a5a0c64ce5?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 510,
          },
          {
            id: "mango-delight-jar",
            name: "Mango Delight Jar",
            description:
              "Mango mousse layered with sponge and fresh mango chunks.",
            priceMinor: 360,
            imageUrl:
              "https://images.unsplash.com/photo-1562007908-17c67e878c88?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 340,
          },
          {
            id: "oreo-cheesecake-jar",
            name: "Oreo Cheesecake Jar",
            description: "Crushed Oreos layered with no-bake cheesecake cream.",
            priceMinor: 380,
            imageUrl:
              "https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 470,
          },
          {
            id: "gulab-jamun-cheesecake",
            name: "Gulab Jamun Cheesecake",
            description:
              "Fusion jar with mini gulab jamuns and cardamom cheesecake cream.",
            priceMinor: 440,
            imageUrl:
              "https://images.unsplash.com/photo-1606312619070-d48b4c652a52?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 520,
          },
          {
            id: "strawberry-trifle-jar",
            name: "Strawberry Trifle Jar",
            description:
              "Vanilla sponge, strawberry compote, and whipped cream layers.",
            priceMinor: 340,
            imageUrl:
              "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 360,
          },
        ],
      },
    ],
  },
  "diet-kitchen": {
    id: "diet-kitchen",
    name: "Diet Kitchen",
    slug: "diet-kitchen",
    categories: [
      {
        id: "salads",
        name: "Salads",
        slug: "salads",
        items: [
          {
            id: "garden-crunch-salad",
            name: "Garden Crunch Salad",
            description: "Crisp greens, seeds, and a lemon-herb vinaigrette.",
            priceMinor: 580,
            imageUrl:
              "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["vegan", "gluten-free"],
            calories: 260,
          },
          {
            id: "quinoa-avocado-bowl",
            name: "Quinoa Avocado Bowl",
            description: "Warm quinoa with avocado, chickpeas, and tahini.",
            priceMinor: 640,
            imageUrl:
              "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["vegan", "high-protein"],
            calories: 420,
          },
          {
            id: "grilled-paneer-salad",
            name: "Grilled Paneer Salad",
            description:
              "Char-grilled paneer on a bed of greens with balsamic dressing.",
            priceMinor: 560,
            imageUrl:
              "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["high-protein", "gluten-free"],
            calories: 380,
          },
          {
            id: "mediterranean-chickpea-salad",
            name: "Mediterranean Chickpea Salad",
            description:
              "Chickpeas, olives, cucumber, and feta in an olive oil dressing.",
            priceMinor: 540,
            imageUrl:
              "https://images.unsplash.com/photo-1512852939750-1305098529bf?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["high-protein", "gluten-free"],
            calories: 360,
          },
          {
            id: "smoked-chicken-caesar",
            name: "Smoked Chicken Caesar",
            description:
              "Romaine, smoked chicken, parmesan, and a light caesar dressing.",
            priceMinor: 680,
            imageUrl:
              "https://images.unsplash.com/photo-1550304943-4f24f54ddde9?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            dietaryTags: ["high-protein"],
            calories: 440,
          },
          {
            id: "thai-papaya-salad",
            name: "Thai Papaya Salad",
            description: "Green papaya tossed with peanuts, lime, and chilli.",
            priceMinor: 460,
            imageUrl:
              "https://images.unsplash.com/photo-1565895405227-31cffbe0cf86?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["vegan", "spicy", "gluten-free"],
            calories: 240,
          },
        ],
      },
      {
        id: "protein-bowls",
        name: "Protein Bowls",
        slug: "protein-bowls",
        items: [
          {
            id: "grilled-chicken-power-bowl",
            name: "Grilled Chicken Power Bowl",
            description: "Lean grilled chicken, brown rice, and roasted veg.",
            priceMinor: 720,
            imageUrl:
              "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            dietaryTags: ["high-protein"],
            calories: 560,
          },
          {
            id: "tofu-buddha-bowl",
            name: "Tofu Buddha Bowl",
            description:
              "Roasted tofu, edamame, quinoa, and peanut-lime dressing.",
            priceMinor: 660,
            imageUrl:
              "https://images.unsplash.com/photo-1546069901-d5bfd2cbfb1f?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["vegan", "high-protein"],
            calories: 520,
          },
          {
            id: "egg-white-breakfast-bowl",
            name: "Egg White Breakfast Bowl",
            description:
              "Egg whites, spinach, cherry tomatoes, and sweet potato hash.",
            priceMinor: 520,
            imageUrl:
              "https://images.unsplash.com/photo-1525351326368-efbb5cb6814d?w=320&h=320&fit=crop&q=80",
            foodType: "egg",
            dietaryTags: ["high-protein", "low-carb"],
            calories: 320,
          },
          {
            id: "steak-quinoa-bowl",
            name: "Steak & Quinoa Bowl",
            description:
              "Pepper-seared steak strips over quinoa, kale, and roasted squash.",
            priceMinor: 820,
            imageUrl:
              "https://images.unsplash.com/photo-1558030006-450675393462?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            dietaryTags: ["high-protein"],
            calories: 620,
          },
          {
            id: "lentil-protein-bowl",
            name: "Lentil Protein Bowl",
            description:
              "Slow-cooked lentils, brown rice, avocado, and lemon tahini.",
            priceMinor: 580,
            imageUrl:
              "https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["vegan", "high-protein"],
            calories: 480,
          },
          {
            id: "salmon-greens-bowl",
            name: "Salmon & Greens Bowl",
            description:
              "Pan-seared salmon, sauteed greens, and a miso ginger dressing.",
            priceMinor: 880,
            imageUrl:
              "https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            dietaryTags: ["high-protein", "gluten-free"],
            calories: 560,
          },
        ],
      },
      {
        id: "smoothies-cold-press",
        name: "Smoothies & Cold Press",
        slug: "smoothies-cold-press",
        items: [
          {
            id: "berry-protein-smoothie",
            name: "Berry Protein Smoothie",
            description:
              "Mixed berries, banana, and whey protein in almond milk.",
            priceMinor: 320,
            imageUrl:
              "https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["high-protein"],
            calories: 260,
          },
          {
            id: "green-detox-smoothie",
            name: "Green Detox Smoothie",
            description:
              "Spinach, apple, cucumber, ginger, and lemon cold press.",
            priceMinor: 280,
            imageUrl:
              "https://images.unsplash.com/photo-1610970881699-44a5587cabec?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["vegan", "gluten-free"],
            calories: 180,
          },
          {
            id: "peanut-banana-shake",
            name: "Peanut Banana Shake",
            description:
              "Peanut butter, banana, oats, and chia in cold skim milk.",
            priceMinor: 300,
            imageUrl:
              "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["high-protein"],
            calories: 320,
          },
          {
            id: "tropical-sunrise-smoothie",
            name: "Tropical Sunrise",
            description:
              "Pineapple, mango, and orange with a hint of turmeric.",
            priceMinor: 260,
            imageUrl:
              "https://images.unsplash.com/photo-1502741338009-cac2772e18bc?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["vegan", "gluten-free"],
            calories: 220,
          },
          {
            id: "beet-ginger-pressed",
            name: "Beet Ginger Press",
            description: "Cold-pressed beet, carrot, apple, and fresh ginger.",
            priceMinor: 280,
            imageUrl:
              "https://images.unsplash.com/photo-1622597467836-f3285f2131b8?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["vegan", "gluten-free"],
            calories: 160,
          },
          {
            id: "matcha-coconut-smoothie",
            name: "Matcha Coconut Smoothie",
            description: "Matcha, coconut milk, banana, and a touch of honey.",
            priceMinor: 320,
            imageUrl:
              "https://images.unsplash.com/photo-1515823064-d6e0c04616a7?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 280,
          },
        ],
      },
    ],
  },
  "bowls-kitchen": {
    id: "bowls-kitchen",
    name: "Bowls Kitchen",
    slug: "bowls-kitchen",
    categories: [
      {
        id: "rice-bowls",
        name: "Rice Bowls",
        slug: "rice-bowls",
        items: [
          {
            id: "smoky-bbq-rice-bowl",
            name: "Smoky BBQ Rice Bowl",
            description:
              "Charred veg, herbed rice, and smoky barbecue dressing.",
            priceMinor: 700,
            imageUrl:
              "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 540,
          },
          {
            id: "peri-paneer-rice-bowl",
            name: "Peri Paneer Rice Bowl",
            description: "Paneer, peppers, and warm grain bowl seasoning.",
            priceMinor: 740,
            imageUrl:
              "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["spicy"],
            calories: 580,
          },
          {
            id: "teriyaki-chicken-bowl",
            name: "Teriyaki Chicken Bowl",
            description:
              "Glazed teriyaki chicken over sesame rice with stir-fried veg.",
            priceMinor: 760,
            imageUrl:
              "https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            calories: 640,
          },
          {
            id: "cajun-shrimp-bowl",
            name: "Cajun Shrimp Rice Bowl",
            description: "Blackened cajun shrimp, lime rice, and charred corn.",
            priceMinor: 820,
            imageUrl:
              "https://images.unsplash.com/photo-1633504581786-316c8002b1b9?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            dietaryTags: ["spicy"],
            calories: 620,
          },
          {
            id: "kimchi-egg-rice-bowl",
            name: "Kimchi Egg Rice Bowl",
            description:
              "Short-grain rice topped with fried egg, kimchi, and sesame.",
            priceMinor: 580,
            imageUrl:
              "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=320&h=320&fit=crop&q=80",
            foodType: "egg",
            dietaryTags: ["spicy"],
            calories: 520,
          },
          {
            id: "mushroom-truffle-bowl",
            name: "Mushroom Truffle Bowl",
            description:
              "Sauteed mushrooms, herbed rice, and a drizzle of truffle oil.",
            priceMinor: 720,
            imageUrl:
              "https://images.unsplash.com/photo-1476124369491-e7addf5db371?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 500,
          },
        ],
      },
      {
        id: "noodle-bowls",
        name: "Noodle Bowls",
        slug: "noodle-bowls",
        items: [
          {
            id: "teriyaki-noodle-bowl",
            name: "Teriyaki Noodle Bowl",
            description: "Saucy noodles with crisp vegetables and sesame.",
            priceMinor: 720,
            imageUrl:
              "https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 560,
          },
          {
            id: "thai-red-curry-noodles",
            name: "Thai Red Curry Noodles",
            description:
              "Rice noodles in spicy coconut red curry broth with basil.",
            priceMinor: 740,
            imageUrl:
              "https://images.unsplash.com/photo-1569562211093-4ed0d0758f12?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["spicy", "vegan"],
            calories: 580,
          },
          {
            id: "hakka-chicken-noodles",
            name: "Hakka Chicken Noodles",
            description:
              "Wok-tossed noodles with shredded chicken and schezwan heat.",
            priceMinor: 680,
            imageUrl:
              "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            dietaryTags: ["spicy"],
            calories: 620,
          },
          {
            id: "ramen-miso-bowl",
            name: "Miso Ramen Bowl",
            description: "Rich miso broth, ramen noodles, soft egg, and nori.",
            priceMinor: 780,
            imageUrl:
              "https://images.unsplash.com/photo-1623341214825-9f4f963727da?w=320&h=320&fit=crop&q=80",
            foodType: "egg",
            calories: 640,
          },
          {
            id: "peanut-sesame-noodles",
            name: "Peanut Sesame Noodles",
            description:
              "Cold noodles in a creamy peanut sesame sauce with cucumber.",
            priceMinor: 620,
            imageUrl:
              "https://images.unsplash.com/photo-1555126634-323283e090fa?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["vegan"],
            calories: 560,
          },
          {
            id: "khao-soi-bowl",
            name: "Khao Soi Bowl",
            description:
              "Northern Thai curry noodle soup with crispy egg noodle crown.",
            priceMinor: 780,
            imageUrl:
              "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["spicy"],
            calories: 600,
          },
        ],
      },
      {
        id: "grain-bowls",
        name: "Grain Bowls",
        slug: "grain-bowls",
        items: [
          {
            id: "mediterranean-farro-bowl",
            name: "Mediterranean Farro Bowl",
            description:
              "Farro, olives, roasted veg, and a lemony yogurt drizzle.",
            priceMinor: 640,
            imageUrl:
              "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["high-protein"],
            calories: 520,
          },
          {
            id: "harissa-chickpea-bowl",
            name: "Harissa Chickpea Bowl",
            description:
              "Spiced chickpeas, bulgur, charred tomato, and herby tahini.",
            priceMinor: 600,
            imageUrl:
              "https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["vegan", "spicy"],
            calories: 500,
          },
          {
            id: "millet-veg-bowl",
            name: "Millet Veg Bowl",
            description:
              "Pearl millet with sauteed veg and a mustard-curd dressing.",
            priceMinor: 560,
            imageUrl:
              "https://images.unsplash.com/photo-1543339308-43e59d6b73a6?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["gluten-free"],
            calories: 460,
          },
          {
            id: "barley-mushroom-bowl",
            name: "Barley Mushroom Bowl",
            description:
              "Pearl barley with roasted mushrooms and caramelised onions.",
            priceMinor: 580,
            imageUrl:
              "https://images.unsplash.com/photo-1476124369491-e7addf5db371?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["vegan"],
            calories: 480,
          },
          {
            id: "buckwheat-chicken-bowl",
            name: "Buckwheat Chicken Bowl",
            description:
              "Herbed buckwheat with shredded chicken and roasted squash.",
            priceMinor: 720,
            imageUrl:
              "https://images.unsplash.com/photo-1559847844-5315695dadae?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            dietaryTags: ["high-protein", "gluten-free"],
            calories: 560,
          },
          {
            id: "freekeh-kale-bowl",
            name: "Freekeh Kale Bowl",
            description:
              "Smoked freekeh with kale, pomegranate, and lemon-olive dressing.",
            priceMinor: 620,
            imageUrl:
              "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["vegan"],
            calories: 460,
          },
        ],
      },
    ],
  },
  "weekend-kitchen": {
    id: "weekend-kitchen",
    name: "Weekend Kitchen",
    slug: "weekend-kitchen",
    categories: [
      {
        id: "weekend-mains",
        name: "Weekend Mains",
        slug: "weekend-mains",
        items: [
          {
            id: "kerala-fish-curry",
            name: "Kerala Fish Curry",
            description:
              "Coconut-based fish curry with curry leaves and kokum.",
            priceMinor: 820,
            imageUrl:
              "https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            dietaryTags: ["spicy"],
            calories: 520,
          },
          {
            id: "appam-stew",
            name: "Appam with Veg Stew",
            description: "Lacy rice appams served with coconut veg stew.",
            priceMinor: 640,
            imageUrl:
              "https://images.unsplash.com/photo-1631452180773-afb1d6d1bb16?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 480,
          },
          {
            id: "mutton-sunday-curry",
            name: "Mutton Sunday Curry",
            description:
              "Slow-cooked mutton in a whole-spice gravy, served with ghee rice.",
            priceMinor: 920,
            imageUrl:
              "https://images.unsplash.com/photo-1631292784640-2b24be784d5c?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            dietaryTags: ["spicy"],
            calories: 720,
          },
          {
            id: "prawns-moilee",
            name: "Prawns Moilee",
            description: "Kerala-style prawn curry in a light coconut gravy.",
            priceMinor: 880,
            imageUrl:
              "https://images.unsplash.com/photo-1633504581786-316c8002b1b9?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            calories: 540,
          },
          {
            id: "nadan-chicken-curry",
            name: "Nadan Chicken Curry",
            description:
              "Home-style Kerala chicken curry with roasted coconut.",
            priceMinor: 760,
            imageUrl:
              "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            dietaryTags: ["spicy"],
            calories: 580,
          },
          {
            id: "veg-thoran-platter",
            name: "Veg Thoran Platter",
            description: "Three-veg thoran with rice, sambar, and papadum.",
            priceMinor: 620,
            imageUrl:
              "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 540,
          },
        ],
      },
      {
        id: "kerala-snacks",
        name: "Kerala Snacks",
        slug: "kerala-snacks",
        items: [
          {
            id: "banana-chips",
            name: "Kerala Banana Chips",
            description:
              "Crisp coconut-oil fried banana chips, lightly salted.",
            priceMinor: 260,
            imageUrl:
              "https://images.unsplash.com/photo-1599490659213-e2b9527bd087?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["vegan", "gluten-free"],
            calories: 320,
          },
          {
            id: "parippu-vada",
            name: "Parippu Vada",
            description:
              "Crunchy lentil fritters with green chillies and curry leaves.",
            priceMinor: 240,
            imageUrl:
              "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["vegan", "spicy"],
            calories: 280,
          },
          {
            id: "pazham-pori",
            name: "Pazham Pori",
            description: "Ripe banana fritters in a crisp chickpea batter.",
            priceMinor: 220,
            imageUrl:
              "https://images.unsplash.com/photo-1625938145744-e380515399b7?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 260,
          },
          {
            id: "unniappam",
            name: "Unniappam",
            description:
              "Jaggery and banana bites fried in ghee, temple-style.",
            priceMinor: 260,
            imageUrl:
              "https://images.unsplash.com/photo-1608835291093-394b0c943a75?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 340,
          },
          {
            id: "kozhi-ada",
            name: "Kozhi Ada",
            description: "Rice parcel steamed with masala chicken filling.",
            priceMinor: 320,
            imageUrl:
              "https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            calories: 360,
          },
          {
            id: "tapioca-chilli",
            name: "Tapioca & Green Chilli",
            description:
              "Steamed tapioca with a fiery green chilli coconut chutney.",
            priceMinor: 280,
            imageUrl:
              "https://images.unsplash.com/photo-1625938145744-e380515399b7?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["spicy", "vegan"],
            calories: 300,
          },
        ],
      },
      {
        id: "breakfast-specials",
        name: "Breakfast Specials",
        slug: "breakfast-specials",
        items: [
          {
            id: "puttu-kadala",
            name: "Puttu & Kadala Curry",
            description:
              "Steamed rice puttu with black chickpea coconut curry.",
            priceMinor: 380,
            imageUrl:
              "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 460,
          },
          {
            id: "idiyappam-stew",
            name: "Idiyappam & Stew",
            description:
              "String hoppers with a gently spiced veg coconut stew.",
            priceMinor: 360,
            imageUrl:
              "https://images.unsplash.com/photo-1631452180773-afb1d6d1bb16?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 420,
          },
          {
            id: "masala-dosa",
            name: "Masala Dosa",
            description: "Crispy rice crepe stuffed with spiced potato masala.",
            priceMinor: 320,
            imageUrl:
              "https://images.unsplash.com/photo-1630383249896-424e482df921?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 440,
          },
          {
            id: "egg-roast-appam",
            name: "Egg Roast with Appam",
            description:
              "Boiled eggs in a rich onion-tomato masala with soft appams.",
            priceMinor: 420,
            imageUrl:
              "https://images.unsplash.com/photo-1525351326368-efbb5cb6814d?w=320&h=320&fit=crop&q=80",
            foodType: "egg",
            dietaryTags: ["spicy"],
            calories: 480,
          },
          {
            id: "poha-plate",
            name: "Poha Plate",
            description:
              "Flattened rice tempered with peanuts, onion, and lemon.",
            priceMinor: 240,
            imageUrl:
              "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["vegan", "gluten-free"],
            calories: 300,
          },
          {
            id: "uttapam-onion-chilli",
            name: "Onion Chilli Uttapam",
            description:
              "Thick rice-lentil pancake topped with onions and green chilli.",
            priceMinor: 280,
            imageUrl:
              "https://images.unsplash.com/photo-1630383249896-424e482df921?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["spicy"],
            calories: 360,
          },
        ],
      },
    ],
  },
  "indian-kitchen": {
    id: "indian-kitchen",
    name: "Indian Kitchen",
    slug: "indian-kitchen",
    categories: [
      {
        id: "curries",
        name: "Curries",
        slug: "curries",
        items: [
          {
            id: "butter-chicken-masala",
            name: "Butter Chicken Masala",
            description: "Rich tomato gravy finished with cream and fenugreek.",
            priceMinor: 760,
            imageUrl:
              "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            calories: 620,
          },
          {
            id: "paneer-makhani",
            name: "Paneer Makhani",
            description: "Soft paneer in a silky makhani sauce.",
            priceMinor: 690,
            imageUrl:
              "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 580,
          },
          {
            id: "dal-makhani",
            name: "Dal Makhani",
            description:
              "Slow-simmered black lentils finished with butter and cream.",
            priceMinor: 520,
            imageUrl:
              "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 520,
          },
          {
            id: "rogan-josh",
            name: "Kashmiri Rogan Josh",
            description:
              "Slow-cooked lamb in a Kashmiri chilli and yogurt gravy.",
            priceMinor: 880,
            imageUrl:
              "https://images.unsplash.com/photo-1631292784640-2b24be784d5c?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            dietaryTags: ["spicy"],
            calories: 720,
          },
          {
            id: "chole-masala",
            name: "Amritsari Chole",
            description: "Punjabi chickpeas simmered with whole spices.",
            priceMinor: 460,
            imageUrl:
              "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["vegan"],
            calories: 480,
          },
          {
            id: "egg-curry",
            name: "Dhaba Egg Curry",
            description: "Boiled eggs in a roadside-style onion-tomato masala.",
            priceMinor: 480,
            imageUrl:
              "https://images.unsplash.com/photo-1525351326368-efbb5cb6814d?w=320&h=320&fit=crop&q=80",
            foodType: "egg",
            dietaryTags: ["spicy"],
            calories: 460,
          },
        ],
      },
      {
        id: "tandoor",
        name: "Tandoor",
        slug: "tandoor",
        items: [
          {
            id: "paneer-tikka-platter",
            name: "Paneer Tikka Platter",
            description: "Fire-finished paneer with mint chutney.",
            priceMinor: 690,
            imageUrl:
              "https://images.unsplash.com/photo-1567188040759-fb8a883dc9d8?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 480,
          },
          {
            id: "tandoori-chicken-half",
            name: "Tandoori Chicken (Half)",
            description: "Yogurt-marinated chicken charred in a clay tandoor.",
            priceMinor: 720,
            imageUrl:
              "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            dietaryTags: ["spicy"],
            calories: 560,
          },
          {
            id: "malai-tikka",
            name: "Murgh Malai Tikka",
            description: "Creamy, mildly spiced chicken tikka with cardamom.",
            priceMinor: 680,
            imageUrl:
              "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            calories: 500,
          },
          {
            id: "seekh-kebab",
            name: "Mutton Seekh Kebab",
            description: "Minced mutton kebabs with onion, chilli, and mint.",
            priceMinor: 820,
            imageUrl:
              "https://images.unsplash.com/photo-1633321088355-d0f81134ca4b?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            dietaryTags: ["spicy"],
            calories: 620,
          },
          {
            id: "tandoori-broccoli",
            name: "Tandoori Broccoli",
            description: "Hung-curd marinated broccoli charred in the tandoor.",
            priceMinor: 540,
            imageUrl:
              "https://images.unsplash.com/photo-1604908177453-7462950a6a3b?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            dietaryTags: ["gluten-free"],
            calories: 320,
          },
          {
            id: "afghani-mushroom",
            name: "Afghani Mushroom",
            description:
              "Button mushrooms in a creamy cashew marinade, tandoor-fired.",
            priceMinor: 580,
            imageUrl:
              "https://images.unsplash.com/photo-1476124369491-e7addf5db371?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 420,
          },
        ],
      },
      {
        id: "breads-rice",
        name: "Breads & Rice",
        slug: "breads-rice",
        items: [
          {
            id: "butter-naan",
            name: "Butter Naan",
            description: "Soft leavened bread brushed with ghee.",
            priceMinor: 180,
            imageUrl:
              "https://images.unsplash.com/photo-1619535860434-cf54aab1a60c?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 320,
          },
          {
            id: "garlic-naan",
            name: "Garlic Naan",
            description:
              "Tandoor-baked naan topped with fresh garlic and coriander.",
            priceMinor: 220,
            imageUrl:
              "https://images.unsplash.com/photo-1619535860434-cf54aab1a60c?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 360,
          },
          {
            id: "laccha-paratha",
            name: "Laccha Paratha",
            description: "Flaky layered whole-wheat paratha, tandoor-finished.",
            priceMinor: 200,
            imageUrl:
              "https://images.unsplash.com/photo-1574653853027-5b3fb00e0b1b?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 380,
          },
          {
            id: "jeera-rice",
            name: "Jeera Rice",
            description: "Long-grain basmati tempered with cumin and ghee.",
            priceMinor: 260,
            imageUrl:
              "https://images.unsplash.com/photo-1596797038530-2c107229654b?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 340,
          },
          {
            id: "hyderabadi-biryani",
            name: "Hyderabadi Chicken Biryani",
            description:
              "Dum-cooked long-grain rice with chicken, saffron, and fried onions.",
            priceMinor: 640,
            imageUrl:
              "https://images.unsplash.com/photo-1596797038530-2c107229654b?w=320&h=320&fit=crop&q=80",
            foodType: "non-veg",
            dietaryTags: ["spicy"],
            calories: 720,
          },
          {
            id: "veg-dum-biryani",
            name: "Veg Dum Biryani",
            description:
              "Aromatic veg biryani sealed and cooked on dum with raita.",
            priceMinor: 520,
            imageUrl:
              "https://images.unsplash.com/photo-1631292784640-2b24be784d5c?w=320&h=320&fit=crop&q=80",
            foodType: "veg",
            calories: 640,
          },
        ],
      },
    ],
  },
};
