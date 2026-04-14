'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { UserButton } from '@clerk/nextjs';
import { motion } from 'framer-motion';
import {
  Brain,
  LayoutDashboard,
  FileSearch,
  FileText,
  User,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { ThemeToggle } from '../../components/ui/theme-toggle';
import { cn } from '../../lib/utils';

const navItems = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard, exact: true },
  { href: '/dashboard/analyze', label: 'Analyze Resume', icon: FileSearch },
  { href: '/dashboard/reports', label: 'My Reports', icon: FileText },
  { href: '/dashboard/interview-prep', label: 'Interview Prep', icon: Sparkles },
  { href: '/dashboard/profile', label: 'Profile', icon: User },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 border-r border-border/60 flex flex-col bg-card/30">
        {/* Logo */}
        <div className="h-16 px-6 flex items-center gap-3 border-b border-border/40">
          <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center">
            <Brain className="w-5 h-5 text-white" />
          </div>
          <span className="font-display font-bold text-lg">ResumeIQ</span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const isActive = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group',
                  isActive
                    ? 'bg-brand-500/10 text-brand-500 border border-brand-500/20'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                )}
              >
                <item.icon
                  className={cn(
                    'w-4.5 h-4.5 shrink-0',
                    isActive ? 'text-brand-500' : 'text-muted-foreground group-hover:text-foreground'
                  )}
                />
                {item.label}
                {isActive && (
                  <ChevronRight className="ml-auto w-3.5 h-3.5 text-brand-500" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom user section */}
        <div className="p-4 border-t border-border/40">
          <div className="flex items-center justify-between">
            <UserButton
              afterSignOutUrl="/"
              appearance={{
                elements: {
                  avatarBox: 'w-8 h-8',
                },
              }}
            />
            <ThemeToggle />
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <div className="h-16 border-b border-border/40 px-8 flex items-center bg-background/80 backdrop-blur-sm shrink-0">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Link href="/dashboard" className="hover:text-foreground transition-colors">
              Dashboard
            </Link>
            {pathname !== '/dashboard' && (
              <>
                <span>/</span>
                <span className="text-foreground capitalize">
                  {pathname.split('/').pop()?.replace('-', ' ')}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Page content */}
        <div className="flex-1 overflow-y-auto p-8">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {children}
          </motion.div>
        </div>
      </main>
    </div>
  );
}