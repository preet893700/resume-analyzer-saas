'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  FileText,
  ArrowRight,
  CheckCircle,
  Clock,
  AlertCircle,
  FileSearch,
} from 'lucide-react';
import { Button } from '../../../components/ui/button';
import { useApiClient, useAuthReady } from '../../../hooks/useApiClient';
import { SkeletonCard } from '../../../components/ui/skeleton-card';
import { cn } from '../../../lib/utils';

function ScoreBadge({ score }: { score: number | null }) {
  if (score == null) return null;
  const color =
    score >= 75
      ? 'bg-brand-500/10 text-brand-500 border-brand-500/20'
      : score >= 50
      ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
      : 'bg-destructive/10 text-destructive border-destructive/20';

  return (
    <div className={cn('px-3 py-1 rounded-full border text-sm font-bold font-mono', color)}>
      {Math.round(score)}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const config = {
    completed: { icon: CheckCircle, label: 'Completed', color: 'text-brand-500' },
    pending: { icon: Clock, label: 'Pending', color: 'text-amber-400' },
    processing: { icon: Clock, label: 'Processing', color: 'text-blue-400' },
    failed: { icon: AlertCircle, label: 'Failed', color: 'text-destructive' },
  }[status] ?? { icon: Clock, label: status, color: 'text-muted-foreground' };

  return (
    <div className={cn('flex items-center gap-1.5 text-sm', config.color)}>
      <config.icon className="w-3.5 h-3.5" />
      {config.label}
    </div>
  );
}

export default function ReportsPage() {
  const api = useApiClient();
  const authReady = useAuthReady();
  const { data: analyses, isLoading } = useQuery({
    queryKey: ['analyses'],
    queryFn: () => api.get('/analyses/').then((r) => r.data),
    enabled: authReady,
    refetchInterval: (query) => {
      const data = query.state.data as any[] | undefined;
      return data?.some((a) => ['pending', 'processing'].includes(a.status)) ? 2000 : false;
    },
  });

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold">My Reports</h1>
          <p className="text-muted-foreground mt-1">
            All your resume analysis results
          </p>
        </div>
        <Button asChild>
          <Link href="/dashboard/analyze">
            <FileSearch className="w-4 h-4 mr-2" />
            New Analysis
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => <SkeletonCard key={i} className="h-20" />)}
        </div>
      ) : !analyses?.length ? (
        <div className="py-24 text-center rounded-2xl border border-dashed border-border/60">
          <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-lg font-medium">No reports yet</p>
          <p className="text-muted-foreground text-sm mt-1">
            Run your first analysis to see your resume score
          </p>
          <Button asChild className="mt-6">
            <Link href="/dashboard/analyze">Analyze My Resume</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {analyses.map((analysis: any, i: number) => (
            <motion.div
              key={analysis.analysis_id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <Link
                href={`/dashboard/reports/${analysis.analysis_id}`}
                className="flex items-center gap-4 p-5 rounded-2xl border border-border/60 bg-card/50 hover:border-brand-500/30 hover:bg-card transition-all group"
              >
                <div className="flex-1 min-w-0">
                  <div className="font-semibold truncate">
                    {analysis.job_title || 'Untitled Position'}
                  </div>
                  <div className="flex items-center gap-3 mt-1.5">
                    <span className="text-sm text-muted-foreground">
                      {analysis.company_name || 'No company'}
                    </span>
                    <span className="text-border">·</span>
                    <span className="text-sm text-muted-foreground">
                      {new Date(analysis.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                    <span className="text-border">·</span>
                    <StatusBadge status={analysis.status} />
                  </div>
                </div>
                <ScoreBadge score={analysis.score} />
                <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-brand-500 transition-colors shrink-0" />
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}