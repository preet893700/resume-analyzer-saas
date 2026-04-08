'use client';

import Link from 'next/link';
import { useUser } from '@clerk/nextjs';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  FileSearch,
  TrendingUp,
  FileText,
  ArrowRight,
  Zap,
  Clock,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import { Button } from '../../components/ui/button';
import { useApiClient, useAuthReady } from '../../hooks/useApiClient';
import { SkeletonCard } from '../../components/ui/skeleton-card';

export default function DashboardPage() {
  const { user } = useUser();
  const api = useApiClient();
  const authReady = useAuthReady();

  const { data: analyses, isLoading } = useQuery({
    queryKey: ['analyses'],
    queryFn: () => api.get('/analyses/').then((r) => r.data),
    enabled: authReady,
  });

  const recent = analyses?.slice(0, 5) ?? [];
  const avgScore =
    analyses?.filter((a: any) => a.score != null).reduce((sum: number, a: any) => sum + a.score, 0) /
    (analyses?.filter((a: any) => a.score != null).length || 1);

  const statusIcon = (status: string) => {
    if (status === 'completed') return <CheckCircle className="w-4 h-4 text-brand-500" />;
    if (status === 'failed') return <AlertCircle className="w-4 h-4 text-destructive" />;
    return <Clock className="w-4 h-4 text-amber-400 animate-spin" />;
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-display font-bold">
          Welcome back, {user?.firstName || 'there'} 👋
        </h1>
        <p className="text-muted-foreground mt-1">
          Your resume analysis dashboard
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            label: 'Total Analyses',
            value: analyses?.length ?? 0,
            icon: FileText,
            color: 'text-blue-400',
            bg: 'bg-blue-500/10',
          },
          {
            label: 'Avg. Score',
            value: analyses?.length ? `${avgScore?.toFixed(0)}` : '—',
            icon: TrendingUp,
            color: 'text-brand-500',
            bg: 'bg-brand-500/10',
          },
          {
            label: 'This Month',
            value: analyses?.filter((a: any) => {
              const d = new Date(a.created_at);
              const now = new Date();
              return d.getMonth() === now.getMonth();
            }).length ?? 0,
            icon: Zap,
            color: 'text-amber-400',
            bg: 'bg-amber-500/10',
          },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="p-6 rounded-2xl border border-border/60 bg-card/50"
          >
            <div className={`w-10 h-10 rounded-xl ${stat.bg} flex items-center justify-center mb-3`}>
              <stat.icon className={`w-5 h-5 ${stat.color}`} />
            </div>
            <div className="text-2xl font-bold font-mono">{isLoading ? '...' : stat.value}</div>
            <div className="text-sm text-muted-foreground mt-1">{stat.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Quick action */}
      <div className="p-6 rounded-2xl border border-brand-500/20 bg-gradient-to-br from-brand-500/5 to-transparent">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-lg">Analyze a new resume</h2>
            <p className="text-muted-foreground text-sm mt-1">
              Upload your resume and a job description to get instant AI feedback
            </p>
          </div>
          <Button asChild className="shrink-0">
            <Link href="/dashboard/analyze">
              <FileSearch className="w-4 h-4 mr-2" />
              Start Analysis
            </Link>
          </Button>
        </div>
      </div>

      {/* Recent analyses */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-lg">Recent Analyses</h2>
          <Link
            href="/dashboard/reports"
            className="text-sm text-brand-500 hover:text-brand-400 flex items-center gap-1"
          >
            View all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
          </div>
        ) : recent.length === 0 ? (
          <div className="py-16 text-center rounded-2xl border border-dashed border-border/60">
            <FileText className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No analyses yet.</p>
            <Button asChild className="mt-4" variant="outline">
              <Link href="/dashboard/analyze">Run your first analysis</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {recent.map((analysis: any, i: number) => (
              <motion.div
                key={analysis.analysis_id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Link
                  href={`/dashboard/reports/${analysis.analysis_id}`}
                  className="flex items-center gap-4 p-4 rounded-xl border border-border/60 bg-card/50 hover:border-brand-500/30 hover:bg-card transition-all group"
                >
                  <div className="shrink-0">{statusIcon(analysis.status)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">
                      {analysis.job_title || 'Untitled Role'}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {analysis.company_name || 'No company'} ·{' '}
                      {new Date(analysis.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  {analysis.score != null && (
                    <div className="shrink-0 text-right">
                      <div className="text-lg font-bold font-mono text-brand-500">
                        {Math.round(analysis.score)}
                      </div>
                      <div className="text-xs text-muted-foreground">score</div>
                    </div>
                  )}
                  <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-brand-500 transition-colors shrink-0" />
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}