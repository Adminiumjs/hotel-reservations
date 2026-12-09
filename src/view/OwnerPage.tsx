/**
 * ONE OF THE HOUSE'S PAGES, AT `/pages/<address>`, inside the site's own
 * header and footer and in the skin it wears: a free screen.
 *
 * A Landing page the owner made on the dashboard, as Adminium serves it to
 * this install (`_pages/`, the Landing pages add-on attached and switched
 * on; `../app/pages.ts`) in the site page format, or version 1 from a server
 * without sites, drawn by the skin kit's page renderer; where there is none
 * at that address, the worn skin package's own page of that address;
 * else the site's own "That page is not here". A draft, a page switched off
 * and a page nobody made are the same answer. The Landing page wins an
 * address both have: the owner switches it off to show the skin's. The kit
 * checks every document again before it draws it, draws text as text, and
 * takes pictures and links only through the site (`pictureUrl`, `SkinLink`).
 * With no Landing pages add-on the screen is the not-found page.
 */
import { shopPageHead } from "@adminiumjs/skin-kit";
import { PageView, SkinPage } from "@adminiumjs/skin-kit/react";
import "@adminiumjs/skin-kit/page.css";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  Check,
  ChevronRight,
  Clock,
  Coffee,
  Gift,
  Heart,
  House,
  Info,
  Leaf,
  Lock,
  Mail,
  MapPin,
  Menu,
  Move,
  Music,
  Phone,
  Scissors,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  ThumbsUp,
  Truck,
  Users,
  Utensils,
  VolumeX,
  Wind,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, type ReactNode } from "react";

import { ownerPages, type PageEntry, type ServedPage } from "../app/pages.ts";
import { tr } from "../i18n/tr.ts";
import { PAGE_ADDRESS } from "../surface-nav.ts";
import { SKIN, SkinLink } from "./skin/kit.tsx";
import { pageRoute } from "./skin/routes.ts";

/** A page's icons: the site format's closed list (the Landing pages' twenty and its own), each one of the site's own. */
const PAGE_ICONS: Readonly<Record<string, LucideIcon>> = {
  check: Check,
  star: Star,
  heart: Heart,
  "shield-check": ShieldCheck,
  clock: Clock,
  calendar: Calendar,
  "map-pin": MapPin,
  phone: Phone,
  mail: Mail,
  truck: Truck,
  leaf: Leaf,
  sparkles: Sparkles,
  zap: Zap,
  wind: Wind,
  "volume-x": VolumeX,
  move: Move,
  users: Users,
  wrench: Wrench,
  "thumbs-up": ThumbsUp,
  lock: Lock,
  // The site format's own, after the Landing pages' twenty.
  "arrow-right": ArrowRight,
  "arrow-left": ArrowLeft,
  "chevron-right": ChevronRight,
  menu: Menu,
  search: Search,
  "shopping-bag": ShoppingBag,
  utensils: Utensils,
  coffee: Coffee,
  scissors: Scissors,
  camera: Camera,
  music: Music,
  gift: Gift,
  home: House,
  info: Info,
};

function pageIcon(name: string, className: string | undefined): ReactNode {
  const Drawn = Object.hasOwn(PAGE_ICONS, name) ? PAGE_ICONS[name] : undefined;
  return Drawn === undefined ? null : (
    <span className={className}>
      <Drawn size={20} aria-hidden="true" />
    </span>
  );
}

/** A picture's address as the read gave it (its `file`): only a path on this site, which the kit checks again. */
const sitePath = (file: string): string | null => (file.startsWith("/") && !file.startsWith("//") && !file.includes("\\") ? file : null);

/** The pages the nav and the footer name: the live Landing pages, then the worn skin package's own (below the kit's provider). */
export function useOwnerPages(landing: readonly PageEntry[]): { address: string; title: string }[] {
  const skin = SKIN.usePages();
  return useMemo(() => ownerPages(landing, skin), [landing, skin]);
}

export function OwnerPage({ address, read, houseName, notFound }: { address: string; read: ServedPage | null | undefined; houseName: string; notFound: ReactNode }) {
  const skinPages = SKIN.usePages();
  // The page's title in the tab while it shows.
  const title = read === undefined || read === null ? null : (shopPageHead(read)?.title ?? null);
  useEffect(() => {
    if (title === null) return undefined;
    document.title = title;
    return () => {
      document.title = houseName;
    };
  }, [title, houseName]);

  if (read === undefined) {
    return (
      <section className="wh-owner-page" aria-busy="true">
        <span className="wh-sr">{tr("Loading the page")}</span>
        <div className="wh-owner-page-wait" />
      </section>
    );
  }
  if (read === null) {
    // No Landing page here: the worn skin package's own page of this address, if it has one; else the 404.
    if (!skinPages.some((p) => p.address === address)) return notFound;
    return (
      <section className="wh-owner-page">
        <SkinPage address={address} fallback={notFound} />
      </section>
    );
  }
  return (
    <section className="wh-owner-page">
      <PageView
        page={read}
        kind="served"
        pictureUrl={sitePath}
        // Another page by its address, followed by the site's own navigation.
        pageRoute={(key) => (PAGE_ADDRESS.test(key) ? pageRoute(key) : null)}
        renderLink={(props) => <SkinLink {...props} />}
        renderIcon={pageIcon}
        fallback={notFound}
      />
    </section>
  );
}
