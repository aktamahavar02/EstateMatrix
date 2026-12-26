import type { UnitCategory } from "@niveshghar/api/rera/inventory-types";
import { cn } from "@niveshghar/ui/lib/utils";
import {
  BlocksIcon, BoxIcon, BriefcaseBusinessIcon, Building2Icon, BuildingIcon, CastleIcon,
  DoorOpenIcon, FactoryIcon, HouseIcon, LandPlotIcon, ShoppingBagIcon, StoreIcon,
  WarehouseIcon, type LucideIcon,
} from "lucide-react";

const icons: Record<UnitCategory, [LucideIcon, string]> = {
  flat: [Building2Icon, "text-(--chart-principal)"],
  bungalow: [HouseIcon, "text-(--chart-principal)"],
  villa: [CastleIcon, "text-(--chart-principal)"],
  "row-house": [BlocksIcon, "text-(--chart-principal)"],
  residential: [DoorOpenIcon, "text-(--chart-principal)"],
  shop: [StoreIcon, "text-(--chart-expenditure)"],
  office: [BriefcaseBusinessIcon, "text-(--chart-expenditure)"],
  showroom: [ShoppingBagIcon, "text-(--chart-expenditure)"],
  commercial: [BuildingIcon, "text-(--chart-expenditure)"],
  plot: [LandPlotIcon, "text-(--chart-fees)"],
  "industrial-shed": [FactoryIcon, "text-warning"],
  warehouse: [WarehouseIcon, "text-warning"],
  other: [BoxIcon, "text-muted-foreground"],
};

export function UnitTypeIcon({ category, className }: { category?: UnitCategory | null; className?: string }) {
  const [Icon, color] = icons[category ?? "other"];
  return <Icon aria-hidden="true" className={cn("size-4 shrink-0", color, className)} />;
}
