export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type Tomato = 'none' | 'swap' | 'split' | 'core';
export type HealthLevel = 'very-good' | 'good' | 'medium' | 'sometimes' | 'treat';

export interface RecipeIngredient {
  id: string; name: string; qty: number | null; unit: string; note: string | null;
  optional: boolean; pantry: boolean; group: string | null; grams: number | null; text: string;
}
export interface Step {
  title: string; text: string; uses: string[]; timer_min: number | null; meanwhile: boolean; picture: string;
}
export interface Nutrition {
  kcal: number; protein_g: number; veg_portions: number; fibre_g: number; satfat_g: number;
  sugar_added_g: number; sugar_total_g: number; salt_g: number; nutri_score: string;
  processed: 'none' | 'some' | 'high'; processed_share: number; estimated: boolean;
}
export type Meal = 'dinner' | 'breakfast' | 'baking';
export interface Steamer { note: string | null; items: { what: string; temp_c: number; minutes: number }[] }
export interface Recipe {
  /** For breakfasts, `makes_evenings` is the number of mornings it lasts. */
  id: string; meal: Meal; title: string; subtitle: string | null; category: string;
  minutes_work: number; minutes_wait: number; serves: number; makes_evenings: number;
  ingredients: RecipeIngredient[]; steps: Step[]; seasons: Season[]; tags: string[]; diet: string[];
  tomato: Tomato; tomato_note: string | null; difficulty: 1 | 2 | 3; mess: 1 | 2 | 3;
  nutrition: Nutrition;
  health: { score: number; level: HealthLevel; colour: string; winner: boolean; reasons: string[]; parts: Record<string, number> };
  steamer?: Steamer | null;
  /** A second meal under which the same recipe is listed. */
  also?: { meal: Meal; category: string } | null;
  /** Set when the family's own version is shown. */
  edited?: string;
  swaps: string[]; source: string; tested: boolean;
  image: { file: string; credit: string; licence: string; licence_url: string } | null;
}
export interface Ingredient {
  id: string; name: string; name_sk: string | null; section: string; pantry: boolean; contains_tomato: boolean;
}

/* ---------- healthy eating, data/guide.json ---------- */
export interface Side { name: string; recipe: string | null; kcal: number; protein_g: number; fibre_g: number; sugar_added_g: number; why: string[] }
export interface Guide {
  intro: string;
  sections: { id: string; title: string; text: string[]; points: { title: string; text: string }[] }[];
  avoid: { food: string; why: string; instead: string }[];
  comparisons: { meal: string; title: string; better: Side; worse: Side; lesson: string }[];
  week: { day: string; breakfast: string | null; dinner: string | null; dinner_text: string | null; why: string }[];
  week_rules: string[]; sources: { title: string; url: string }[];
}
