import {
  Baby,
  Book,
  Car,
  Coffee,
  Dumbbell,
  Gamepad2,
  Headphones,
  House,
  Laptop,
  PawPrint,
  Plane,
  Shirt,
  ShoppingBasket,
  Smartphone,
  Sparkles,
  Tag,
  Ticket,
  Utensils,
  Wine,
  Wrench,
  type LucideIcon,
} from "lucide-react";

/**
 * Categories store an icon *name* in the database; this is the allow-list that
 * turns it into a component. Unknown names fall back to a generic tag.
 */
const ICONS: Record<string, LucideIcon> = {
  Baby,
  Book,
  Car,
  Coffee,
  Dumbbell,
  Gamepad2,
  Headphones,
  House,
  Laptop,
  PawPrint,
  Plane,
  Shirt,
  ShoppingBasket,
  Smartphone,
  Sparkles,
  Tag,
  Ticket,
  Utensils,
  Wine,
  Wrench,
};

export function CategoryIcon({
  name,
  className = "h-4 w-4",
}: {
  name: string | null | undefined;
  className?: string;
}) {
  const Icon = ICONS[name ?? ""] ?? Tag;
  return <Icon className={className} strokeWidth={2} aria-hidden="true" />;
}
