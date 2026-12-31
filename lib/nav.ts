import type { LucideIcon } from "lucide-react";
import { ChartColumn, Bot, Boxes, CircuitBoard, Calculator, Cog, ClipboardList, Compass, Gamepad2, GraduationCap, Hammer, ListOrdered, HeartHandshake, MapPin, School, Trophy, UsersRound, Cpu, Layers, PackageSearch, Plug, Radio, Route, ShoppingCart, Usb, Users, Wrench } from "lucide-react";
import type { common } from "@/lib/i18n/messages/common";
import { MAKER } from "@/lib/edition";
import { UNDERLINGS_URL } from "@/lib/underlings";

type T = (typeof common)["en"];
export type NavLink = { label: string; href: string; description?: string; icon?: LucideIcon; group?: string };
export type NavItem =
  | { key: string; label: string; href: string; icon: LucideIcon; badge?: string }
  | { key: string; label: string; icon: LucideIcon; children: NavLink[]; sections?: string[] };

/** Single source of truth for header, mobile sheet and footer, in the current language. */
export function buildNav(t: T): NavItem[] {
  const items: NavItem[] = [
    { key: "projects", label: t.nav.hub, icon: CircuitBoard, children: [
      { label: t.nav.allBuilds, href: "/projects", description: t.nav.allBuildsDesc, icon: Layers },
      { label: t.nav.workshop, href: "/workshop", description: t.nav.workshopDesc, icon: Hammer },
      { label: t.nav.turn, href: "/turn", description: t.nav.turnDesc, icon: Cog },
      { label: t.nav.tracks, href: "/tracks", description: t.nav.tracksDesc, icon: Route },
      { label: t.nav.classes, href: "/classes", description: t.nav.classesDesc, icon: School },
      { label: t.nav.robotics, href: "/projects?category=robotics", description: t.nav.roboticsDesc, icon: Bot },
      { label: "Arduino", href: "/projects?board=arduino", description: t.nav.arduinoDesc, icon: Cpu },
      { label: "ESP32", href: "/projects?board=esp32", description: t.nav.esp32Desc, icon: Radio },
    ]},
    { key: "ftc", label: t.nav.ftc, icon: Trophy, sections: ["ftc", "first", "impact", "team"], children: [
      { label: t.nav.academy, href: "/ftc", description: t.nav.academyDesc, icon: GraduationCap, group: t.nav.groupLearn },
      { label: t.nav.ftcTools, href: "/ftc/tools", description: t.nav.ftcToolsDesc, icon: Calculator, group: t.nav.groupLearn },
      { label: t.nav.simulator, href: "/ftc/simulator", description: t.nav.simulatorDesc, icon: Gamepad2, group: t.nav.groupLearn },
      { label: t.nav.fllSim, href: "/fll/simulator", description: t.nav.fllSimDesc, icon: Bot, group: t.nav.groupLearn },
      { label: t.nav.teamHub, href: "/team-hub", description: t.nav.teamHubDesc, icon: UsersRound, group: t.nav.groupTeam },
      { label: t.nav.first, href: "/first", description: t.nav.firstDesc, icon: Compass, group: t.nav.groupTeam },
      { label: t.nav.kz, href: "/first/kazakhstan", description: t.nav.kzDesc, icon: MapPin, group: t.nav.groupTeam },
      { label: t.nav.kzTeams, href: "/teams", description: t.nav.kzTeamsDesc, icon: ListOrdered, group: t.nav.groupTeam },
      { label: t.nav.clubKit, href: "/first/club-kit", description: t.nav.clubKitDesc, icon: School, group: t.nav.groupTeam },
      { label: t.nav.connect, href: "/connect", description: t.nav.connectDesc, icon: HeartHandshake, group: t.nav.groupReach },
      { label: t.nav.schools, href: "/schools", description: t.nav.schoolsDesc, icon: School, group: t.nav.groupReach },
      { label: t.nav.evidence, href: "/evidence", description: t.nav.evidenceDesc, icon: ClipboardList, group: t.nav.groupReach },
      { label: t.nav.impact, href: "/impact", description: t.nav.impactDesc, icon: ChartColumn, group: t.nav.groupReach },
    ]},
    { key: "lab", label: t.nav.lab, href: "/lab", icon: GraduationCap },
    { key: "components", label: t.nav.components, href: "/components", icon: Boxes },
    { key: "tools", label: t.nav.tools, icon: Wrench, sections: ["finder", "serial", "mcp"], children: [
      { label: t.nav.finder, href: "/finder", description: t.nav.finderDesc, icon: PackageSearch },
      { label: t.nav.shopping, href: "/shopping", description: t.nav.shoppingDesc, icon: ShoppingCart },
      { label: t.nav.serial, href: "/serial", description: t.nav.serialDesc, icon: Usb },
      { label: t.nav.mcp, href: "/mcp", description: t.nav.mcpDesc, icon: Plug },
    ]},
    { key: "community", label: t.nav.community, href: "/community", icon: Users },
  ];
  return MAKER ? items.filter((i) => i.key !== "ftc") : items;
}

export function buildFooter(t: T): { title: string; links: NavLink[] }[] {
  const cols = [
    { title: t.footer.build, links: [
      { label: t.nav.lab, href: "/lab" },
      { label: t.nav.hub, href: "/projects" },
      { label: t.nav.workshop, href: "/workshop" },
      { label: t.nav.turn, href: "/turn" },
      { label: t.nav.tracks, href: "/tracks" },
      { label: t.nav.classes, href: "/classes" },
      { label: t.nav.robotics, href: "/projects?category=robotics" },
      { label: t.nav.components, href: "/components" },
    ]},
    { title: t.nav.ftc, links: [
      { label: t.nav.academy, href: "/ftc" },
      { label: t.nav.first, href: "/first" },
      { label: t.nav.teamHub, href: "/team-hub" },
      { label: t.nav.ftcTools, href: "/ftc/tools" },
      { label: t.nav.simulator, href: "/ftc/simulator" },
      { label: t.nav.fllSim, href: "/fll/simulator" },
      { label: t.nav.impact, href: "/impact" },
      { label: t.nav.evidence, href: "/evidence" },
      { label: t.nav.schools, href: "/schools" },
      { label: t.nav.connect, href: "/connect" },
      { label: t.nav.kz, href: "/first/kazakhstan" },
      { label: t.nav.kzTeams, href: "/teams" },
      { label: t.nav.clubKit, href: "/first/club-kit" },
    ]},
    { title: t.nav.tools, links: [
      { label: t.nav.finder, href: "/finder" },
      { label: t.nav.shopping, href: "/shopping" },
      { label: t.nav.serial, href: "/serial" },
      { label: t.nav.mcp, href: "/mcp" },
    ]},
    { title: t.footer.community, links: [
      { label: t.footer.buildLogs, href: "/community" },
      { label: t.footer.guides, href: "/projects" },
      { label: t.footer.about, href: "/about" },
      { label: "Underlings", href: UNDERLINGS_URL },
    ]},
  ];
  return MAKER ? cols.filter((c) => c.title !== t.nav.ftc) : cols;
}

/** Which top-level section a pathname belongs to (header underline + tab bar). */
export function sectionOf(pathname: string): string {
  if (pathname === "/") return "home";
  if (pathname.startsWith("/profile")) return "profile";
  if (pathname === "/class" || pathname === "/classes") return "projects";
  if (["/projects", "/tracks", "/workshop"].some((p) => pathname.startsWith(p))) return "projects";
  if (pathname.startsWith("/lab")) return "lab";
  if (pathname.startsWith("/ftc") || pathname.startsWith("/fll")) return "ftc";
  if (pathname.startsWith("/first")) return "first";
  if (pathname === "/team-hub" || pathname.startsWith("/team-hub/") || pathname === "/teams") return "team";
  if (["/impact", "/evidence", "/schools", "/connect"].some((p) => pathname === p || pathname.startsWith(`${p}/`))) return "impact";
  if (pathname.startsWith("/components")) return "components";
  if (pathname.startsWith("/finder") || pathname.startsWith("/shopping")) return "finder";
  if (pathname.startsWith("/serial")) return "serial";
  if (pathname === "/mcp") return "mcp";
  if (pathname.startsWith("/community")) return "community";
  return "";
}
