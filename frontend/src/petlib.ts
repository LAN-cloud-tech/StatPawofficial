export type ActivityDef = { key: string; label: string; icon: string; field: string; hours: number; emoji: string };

export const ACTIVITIES: ActivityDef[] = [
  { key: "Feed", label: "Feed", icon: "restaurant", field: "last_fed_at", hours: 12, emoji: "🍽️" },
  { key: "Walk", label: "Walk", icon: "walk", field: "last_walked_at", hours: 12, emoji: "🚶" },
  { key: "Play", label: "Play", icon: "tennisball", field: "last_played_at", hours: 12, emoji: "🎾" },
  { key: "Water", label: "Water", icon: "water", field: "last_water_change_at", hours: 24, emoji: "💧" },
  { key: "Litter", label: "Litter", icon: "trash", field: "last_litter_change_at", hours: 24, emoji: "🧹" },
  { key: "Cage", label: "Clean", icon: "sparkles", field: "last_cage_clean_at", hours: 24, emoji: "🧼" },
];

export function timeAgo(ts: number | null | undefined): string {
  if (!ts) return "Never";
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function isOverdue(ts: number | null | undefined, hours: number): boolean {
  if (!ts) return false;
  return Date.now() - ts > hours * 3600000;
}

export type Pet = {
  id: string;
  name: string;
  species: string;
  breed?: string;
  gender?: string;
  age?: number;
  weight?: number;
  photo?: string;
  microchip?: string;
  insurance_provider?: string;
  insurance_policy?: string;
  allergies?: string;
  emergency_contact?: string;
  emergency_phone?: string;
  [key: string]: any;
};

export const SPECIES = [
  { name: "Dog", emoji: "🐶", free: true },
  { name: "Cat", emoji: "🐱", free: true },
  { name: "Bird", emoji: "🐦", free: false },
  { name: "Rabbit", emoji: "🐰", free: false },
  { name: "Hamster", emoji: "🐹", free: false },
  { name: "Fish", emoji: "🐠", free: false },
  { name: "Reptile", emoji: "🦎", free: false },
  { name: "Horse", emoji: "🐴", free: false },
];
