import {
  BookOpen,
  Repeat2,
  MessageCircleQuestion,
  Blocks,
  Image as ImageIcon,
  MessageSquareText,
  GraduationCap,
  type LucideProps,
} from "lucide-react";

const ICONS: Record<string, React.ComponentType<LucideProps>> = {
  BookOpen,
  Repeat2,
  MessageCircleQuestion,
  Blocks,
  Image: ImageIcon,
  MessageSquareText,
  GraduationCap,
};

/** Render a lucide icon by its name string (used with MODULE_META.icon). */
export function ModuleIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? BookOpen;
  return <Icon className={className} />;
}
