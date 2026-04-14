'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  FileText,
  ArrowRight,
  CheckCircle,
  Clock,
  AlertCircle,
  FileSearch,
  Sparkles,
  MessageSquare,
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
    active: { icon: Clock, label: 'In Progress', color: 'text-blue-400' },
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
  const [activeTab, setActiveTab] = useState<'resume' | 'interview'>('resume');

  // Resume Analyses Query
  const { data: analyses, isLoading: isLoadingAnalyses } = useQuery({
    queryKey: ['analyses'],
    queryFn: () => api.get('/analyses/').then((r) => r.data),
    enabled: authReady && activeTab === 'resume',
    refetchInterval: (query) => {
      const data = query.state.data as any[] | undefined;
      return data?.some((a) => ['pending', 'processing'].includes(a.status)) ? 2000 : false;
    },
  });

  // Interview Sessions Query
  const { data: interviewSessions, isLoading: isLoadingInterviews } = useQuery({
    queryKey: ['interview-sessions'],
    queryFn: () => api.get('/interview-prep/sessions').then((r) => r.data),
    enabled: authReady && activeTab === 'interview',
  });

  const isLoading = activeTab === 'resume' ? isLoadingAnalyses : isLoadingInterviews;
  const currentData = activeTab === 'resume' ? analyses : interviewSessions;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold">My Reports</h1>
          <p className="text-muted-foreground mt-1">
            Access your resume analysis and interview performance history
          </p>
        </div>
        <Button asChild>
          <Link href={activeTab === 'resume' ? "/dashboard/analyze" : "/dashboard/interview-prep"}>
            {activeTab === 'resume' ? <FileSearch className="w-4 h-4 mr-2" /> : <Sparkles className="w-4 h-4 mr-2" />}
            New {activeTab === 'resume' ? 'Analysis' : 'Interview'}
          </Link>
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-muted/50 rounded-2xl w-fit">
        <button
          onClick={() => setActiveTab('resume')}
          className={cn(
            "px-6 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 flex items-center gap-2",
            activeTab === 'resume' 
              ? "bg-card text-foreground shadow-sm border border-border/40" 
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <FileText className="w-4 h-4" />
          Resume Reports
        </button>
        <button
          onClick={() => setActiveTab('interview')}
          className={cn(
            "px-6 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 flex items-center gap-2",
            activeTab === 'interview' 
              ? "bg-card text-foreground shadow-sm border border-border/40" 
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <MessageSquare className="w-4 h-4" />
          Interview Prep
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => <SkeletonCard key={i} className="h-20" />)}
        </div>
      ) : !currentData?.length ? (
        <div className="py-24 text-center rounded-3xl border border-dashed border-border/60 bg-muted/20">
          {activeTab === 'resume' ? (
            <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          ) : (
            <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          )}
          <p className="text-lg font-medium text-foreground">No reports found</p>
          <p className="text-muted-foreground text-sm mt-1 max-w-xs mx-auto">
            {activeTab === 'resume' 
              ? "Run your first resume analysis to see your score and feedback."
              : "Complete your first mock interview to see your performance results."}
          </p>
          <Button asChild className="mt-8 rounded-xl h-12 px-8">
            <Link href={activeTab === 'resume' ? "/dashboard/analyze" : "/dashboard/interview-prep"}>
              Get Started
            </Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence mode="popLayout">
            {currentData.map((item: any, i: number) => (
              <motion.div
                key={activeTab === 'resume' ? item.analysis_id : item.session_id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2, delay: i * 0.03 }}
              >
                <Link
                  href={activeTab === 'resume' 
                    ? `/dashboard/reports/${item.analysis_id}` 
                    : `/dashboard/interview-prep/result?id=${item.session_id}`}
                  className="flex items-center gap-4 p-5 rounded-2xl border border-border/40 bg-card/40 backdrop-blur-sm hover:border-brand-500/40 hover:bg-card/80 transition-all group shadow-sm"
                >
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold truncate text-foreground/90">
                      {item.job_title || (activeTab === 'resume' ? 'Untitled Position' : 'Untitled Interview')}
                    </div>
                    <div className="flex items-center gap-2.5 mt-1.5 flex-wrap">
                      <span className="text-sm text-muted-foreground">
                        {item.company_name || 'No company'}
                      </span>
                      <span className="text-border/60 text-xs">·</span>
                      <span className="text-sm text-muted-foreground whitespace-nowrap">
                        {new Date(item.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                      <span className="text-border/60 text-xs text-brand-500/20">·</span>
                      <StatusBadge status={item.status} />
                    </div>
                  </div>
                  <ScoreBadge score={item.score} />
                  <div className="w-9 h-9 rounded-xl bg-muted/50 flex items-center justify-center group-hover:bg-brand-500/10 transition-colors">
                    <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-brand-500 transition-colors shrink-0" />
                  </div>
                </Link>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}