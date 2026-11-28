// The page icon set, shared by the card grid (SectionDirectory) and the
// galaxy map (KnowledgeGalaxy). One map means a page can never show a
// different icon on the map than it does on its card.
//
// Kept beside the components, not in lib/sitePages.ts, because that module is
// data-only and must stay importable without React or lucide.
import {
  Activity, Backpack, BookOpen, Brain, Calculator, CalendarDays, CircleHelp,
  ClipboardCheck, Dices, Gamepad2, GraduationCap, Languages, LayoutGrid, Library, Lightbulb,
  ListChecks, Megaphone, Newspaper, NotebookPen, Package, PenTool, Tag, Timer, UserPlus, Wand2,
} from 'lucide-react';
import type { PageIcon } from '../lib/sitePages';

export const PAGE_ICONS: Record<PageIcon, typeof Megaphone> = {
  megaphone: Megaphone,
  newspaper: Newspaper,
  graduation: GraduationCap,
  timer: Timer,
  clipboard: ClipboardCheck,
  calendar: CalendarDays,
  notebook: NotebookPen,
  kids: Backpack,
  languages: Languages,
  library: Library,
  book: BookOpen,
  gamepad: Gamepad2,
  brain: Brain,
  dice: Dices,
  layout: PenTool,
  activity: Activity,
  wand: Wand2,
  grid: LayoutGrid,
  package: Package,
  list: ListChecks,
  lightbulb: Lightbulb,
  calculator: Calculator,
  tag: Tag,
  help: CircleHelp,
  mail: UserPlus,
};
