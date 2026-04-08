'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft, CheckCircle, XCircle, AlertCircle,
  Zap, TrendingUp, Sparkles, Loader2, RefreshCw,
} from 'lucide-react';
import { Button } from '../../../../components/ui/button';
import { useApiClient, useAuthReady } from '../../../../hooks/useApiClient';
import { cn } from '../../../../lib/utils';

function ScoreRing({ score, size = 120 }: { score: number; size?: number }) {
  const radius = (size - 16) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 75 ? '#22c55e' : score >= 50 ? '#f59e0b' : '#ef4444';
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke="hsl(var(--muted))" strokeWidth="8"/>
        <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke={color} strokeWidth="8"
          strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1.5s cubic-bezier(0.4,0,0.2,1)' }}/>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-3xl font-bold font-mono" style={{ color }}>{Math.round(score)}</div>
        <div className="text-xs text-muted-foreground">/ 100</div>
      </div>
    </div>
  );
}

function ProgressBar({ value, label, color = 'bg-brand-500' }: { value: number; label: string; color?: string }) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono font-semibold">{Math.round(value)}%</span>
      </div>
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <motion.div initial={{ width: 0 }} animate={{ width: `${value}%` }}
          transition={{ duration: 1, ease: 'easeOut', delay: 0.3 }}
          className={cn('h-full rounded-full', color)}/>
      </div>
    </div>
  );
}

export default function ReportPage() {
  const { id } = useParams<{ id: string }>();
  const api = useApiClient();
  const authReady = useAuthReady(); // Wait for Clerk to load + user signed in

  const { data: analysis, isLoading, error } = useQuery({
    queryKey: ['analysis', id],
    queryFn: () => api.get(`/analyses/${id}`).then((r) => r.data),
    enabled: !!id && authReady, // Don't fire until auth token is available
    refetchInterval: (query) => {
      const data = query.state.data as any;
      if (!data) return false;
      return ['pending', 'processing'].includes(data.status) ? 1500 : false;
    },
    retry: 1,
  });

  // Show spinner while auth is loading or query is loading
  if (!authReady || isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
      </div>
    );
  }

  if (error || !analysis) {
    return (
      <div className="text-center py-24">
        <AlertCircle className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
        <p className="text-lg font-medium">Report not found</p>
        <p className="text-sm text-muted-foreground mt-1">
          {(error as any)?.response?.data?.detail || 'This report may not exist.'}
        </p>
        <Button asChild className="mt-4" variant="outline">
          <Link href="/dashboard/reports">Back to Reports</Link>
        </Button>
      </div>
    );
  }

  if (['pending', 'processing'].includes(analysis.status)) {
    return (
      <div className="max-w-xl mx-auto text-center py-24 space-y-4">
        <div className="w-16 h-16 bg-brand-500/10 rounded-full flex items-center justify-center mx-auto">
          <Sparkles className="w-8 h-8 text-brand-500 animate-pulse" />
        </div>
        <h2 className="text-xl font-semibold">Analyzing Your Resume...</h2>
        <p className="text-muted-foreground">This usually takes 10–30 seconds.</p>
        <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          Auto-refreshing every 1.5s
        </div>
      </div>
    );
  }

  if (analysis.status === 'failed') {
    return (
      <div className="max-w-xl mx-auto text-center py-24 space-y-4">
        <XCircle className="w-12 h-12 text-destructive mx-auto" />
        <h2 className="text-xl font-semibold">Analysis Failed</h2>
        <p className="text-muted-foreground text-sm">{analysis.error_message}</p>
        <Button asChild variant="outline"><Link href="/dashboard/analyze">Try Again</Link></Button>
      </div>
    );
  }

  const result = analysis.result;
  const score = result?.score ?? 0;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dashboard/reports"><ArrowLeft className="w-4 h-4 mr-1" />Reports</Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-xl font-display font-bold">{analysis.job_title || 'Resume Analysis'}</h1>
          <p className="text-muted-foreground text-sm">
            {analysis.company_name && `${analysis.company_name} · `}
            {new Date(analysis.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            {analysis.ai_provider_used && (
              <span className="ml-2 px-2 py-0.5 rounded bg-muted text-xs font-mono">via {analysis.ai_provider_used}</span>
            )}
          </p>
        </div>
      </div>

      {result?.ai_explanation && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          className="p-5 rounded-2xl border border-brand-500/20 bg-brand-500/5">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-brand-500 shrink-0 mt-0.5" />
            <p className="text-sm leading-relaxed">{result.ai_explanation}</p>
          </div>
        </motion.div>
      )}

      <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
        className="p-8 rounded-2xl border border-border/60 bg-card/50">
        <div className="flex flex-col sm:flex-row items-center gap-8">
          <ScoreRing score={score} size={140} />
          <div className="flex-1 w-full space-y-4">
            <h2 className="text-lg font-semibold">Overall Match Score</h2>
            <div className="space-y-3">
              <ProgressBar value={result?.skill_match_percentage ?? 0} label="Skill Match" color="bg-brand-500" />
              <ProgressBar value={result?.ats_score ?? 0} label="ATS Compatibility" color="bg-blue-500" />
              <ProgressBar value={result?.keyword_density_score ?? 0} label="Keyword Density" color="bg-amber-400" />
            </div>
          </div>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="p-6 rounded-2xl border border-border/60 bg-card/50">
        <div className="flex items-center gap-2 mb-2">
          <TrendingUp className="w-4 h-4 text-muted-foreground" />
          <h3 className="font-semibold">Experience Gap</h3>
        </div>
        {(result?.experience_gap_years ?? 0) === 0 ? (
          <div className="flex items-center gap-2 text-brand-500">
            <CheckCircle className="w-4 h-4" />
            <span className="text-sm">You meet the experience requirement</span>
          </div>
        ) : (result?.experience_gap_years ?? 0) > 0 ? (
          <div className="flex items-center gap-2 text-amber-400">
            <AlertCircle className="w-4 h-4" />
            <span className="text-sm">{result.experience_gap_years} year{result.experience_gap_years !== 1 ? 's' : ''} below requirement</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-blue-400">
            <CheckCircle className="w-4 h-4" />
            <span className="text-sm">{Math.abs(result?.experience_gap_years ?? 0)} year{Math.abs(result?.experience_gap_years ?? 0) !== 1 ? 's' : ''} over requirement</span>
          </div>
        )}
      </motion.div>

      <div className="grid md:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }}
          className="p-6 rounded-2xl border border-brand-500/20 bg-brand-500/5">
          <div className="flex items-center gap-2 mb-4">
            <CheckCircle className="w-4 h-4 text-brand-500" />
            <h3 className="font-semibold">Matched Skills ({result?.matched_skills?.length ?? 0})</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {result?.matched_skills?.length ? result.matched_skills.map((s: string) => (
              <span key={s} className="px-2.5 py-1 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-500 text-xs font-medium">{s}</span>
            )) : <p className="text-sm text-muted-foreground">No matched skills found</p>}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}
          className="p-6 rounded-2xl border border-destructive/20 bg-destructive/5">
          <div className="flex items-center gap-2 mb-4">
            <XCircle className="w-4 h-4 text-destructive" />
            <h3 className="font-semibold">Missing Skills ({result?.missing_skills?.length ?? 0})</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {result?.missing_skills?.length ? result.missing_skills.map((s: string) => (
              <span key={s} className="px-2.5 py-1 rounded-full bg-destructive/10 border border-destructive/20 text-destructive text-xs font-medium">{s}</span>
            )) : <p className="text-sm text-muted-foreground">No missing skills — great match!</p>}
          </div>
        </motion.div>
      </div>

      {result?.improvement_suggestions?.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
          className="p-6 rounded-2xl border border-border/60 bg-card/50">
          <div className="flex items-center gap-2 mb-5">
            <Zap className="w-4 h-4 text-amber-400" />
            <h3 className="font-semibold">AI Improvement Suggestions</h3>
          </div>
          <ol className="space-y-3">
            {result.improvement_suggestions.map((s: string, i: number) => (
              <motion.li key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.08 }} className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-amber-400/10 border border-amber-400/20 text-amber-400 text-xs font-bold flex items-center justify-center mt-0.5">{i + 1}</span>
                <p className="text-sm leading-relaxed text-muted-foreground">{s}</p>
              </motion.li>
            ))}
          </ol>
        </motion.div>
      )}

      <div className="flex gap-3 pt-4 border-t border-border/40">
        <Button asChild variant="outline"><Link href="/dashboard/analyze">Analyze Another</Link></Button>
        <Button asChild><Link href="/dashboard/reports">All Reports</Link></Button>
      </div>
    </div>
  );
}