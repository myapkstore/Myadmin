import {
  Activity, ArrowDownLeft, ArrowLeftRight, ArrowRight, ArrowUpRight, Bell, CalendarDays,
  ChartNoAxesCombined, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, CreditCard,
  Download, Ellipsis, ExternalLink, FileChartColumn, Filter, Gift, House, Info, LayoutDashboard, LifeBuoy, LogOut,
  Menu, MoreHorizontal, Plus, Search, Settings, ShieldCheck, SlidersHorizontal, TrendingDown,
  TrendingUp, UserRound, Users, Wallet, X, Zap, Palette, ReceiptText, Landmark, Smartphone, Package, Upload, Tag, Pencil, Trash2, Printer, Copy, type LucideIcon
} from 'lucide-react';

export const iconMap: Record<string, LucideIcon> = {
  Activity, ArrowDownLeft, ArrowLeftRight, ArrowRight, ArrowUpRight, Bell, CalendarDays,
  ChartNoAxesCombined, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, CreditCard,
  Download, Ellipsis, ExternalLink, FileChartColumn, Filter, Gift, House, Info, LayoutDashboard, LifeBuoy, LogOut,
  Menu, MoreHorizontal, Plus, Search, Settings, ShieldCheck, SlidersHorizontal, TrendingDown,
  TrendingUp, UserRound, Users, Wallet, X, Zap, Palette, ReceiptText, Landmark, Smartphone, Package, Upload, Tag, Pencil, Trash2, Printer, Copy
};
export function Icon({ name, size = 18, strokeWidth = 1.8, ...props }: { name: string; size?: number; strokeWidth?: number; className?: string }) {
  const Component = iconMap[name] || Activity;
  return <Component size={size} strokeWidth={strokeWidth} {...props} />;
}
