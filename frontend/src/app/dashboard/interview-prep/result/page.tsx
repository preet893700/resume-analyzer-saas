'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { 
  ArrowLeft, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  Sparkles, 
  Loader2, 
  Zap,
  TrendingUp,
  Award,
  MoreHorizontal
} from 'lucide-react';
import { Button } from '../../../../components/ui/button';
import { useApiClient, useAuthReady } from '../../../../hooks/useApiClient';
import { cn } from '../../../../lib/utils';
import Link from 'next/link';

function ScoreRing({ score, size = 120 }: { score: number; size?: number }) {
  const radius = (size - 16) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 75 ? '#22c55e' : score >= 50 ? '#f59e0b' : '#ef4444';
  
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="transform -rotate-90">
        <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke="hsl(var(--muted))" strokeWidth="8"/>
        <circle 
          cx={size/2} cy={size/2} r={radius} 
          fill="none" stroke={color} strokeWidth="8"
          strokeDasharray={circumference} 
          strokeDashoffset={offset} 
          strokeLinecap="round"
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-3xl font-bold font-mono" style={{ color }}>{Math.round(score)}</div>
        <div className="text-[10px] text-muted-foreground uppercase font-bold">Score</div>
      </div>
    </div>
  );
}

export default function InterviewResultPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('id');
  const api = useApiClient();
  const authReady = useAuthReady();

  const { data: evaluation, isLoading } = useQuery({
    queryKey: ['interview-evaluation', sessionId],
    queryFn: () => api.get(`/interview-prep/evaluate/${sessionId}`).then(r => r.data),
    enabled: !!sessionId && authReady,
  });

  if (!authReady || isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-brand-500" />
        <div className="text-center">
          <p className="font-semibold text-lg">Evaluating Performance...</p>
          <p className="text-sm text-muted-foreground">Our AI Recruiter is analyzing your responses.</p>
        </div>
      </div>
    );
  }

  if (!evaluation) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => router.push('/dashboard/reports')}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Reports
        </Button>
        <div className="h-6 w-px bg-border mx-2" />
        <h1 className="text-xl font-display font-bold">Interview Performance Report</h1>
      </div>

      {/* Hero Section */}
      <div className="grid md:grid-cols-3 gap-6">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
          className="md:col-span-1 p-8 rounded-3xl border border-border/60 bg-card/50 flex flex-col items-center justify-center gap-4 text-center">
          <ScoreRing score={evaluation.score} size={160} />
          <div>
            <div className={cn(
              "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest inline-block border",
              evaluation.hiring_readiness === 'High' 
                ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                : evaluation.hiring_readiness === 'Medium'
                ? "bg-amber-500/10 text-amber-500 border-amber-500/20"
                : "bg-destructive/10 text-destructive border-destructive/20"
            )}>
              {evaluation.hiring_readiness} Readiness
            </div>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
          className="md:col-span-2 p-8 rounded-3xl border border-brand-500/20 bg-brand-500/5 space-y-6">
          <div className="flex items-center gap-2 text-brand-500 font-bold">
            <Sparkles className="w-5 h-5" /> Executive Summary
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-600">
                <Award className="w-4 h-4" /> Top Strengths
              </div>
              <ul className="space-y-2">
                {evaluation.strengths.slice(0, 3).map((s: string, i: number) => (
                  <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                    <CheckCircle className="w-3.5 h-3.5 mt-0.5 text-emerald-500 shrink-0" /> {s}
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-600">
                <TrendingUp className="w-4 h-4" /> Improvement Areas
              </div>
              <ul className="space-y-2">
                {evaluation.improvement_areas.slice(0, 3).map((s: string, i: number) => (
                  <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                    <Zap className="w-3.5 h-3.5 mt-0.5 text-amber-500 shrink-0" /> {s}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Detailed Feedback */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold px-2">Detailed Q&A Breakdown</h2>
        <div className="space-y-4">
          {evaluation.detailed_feedback.map((item: any, i: number) => (
            <motion.div 
              key={i} 
              initial={{ opacity: 0, y: 10 }} 
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="p-6 rounded-2xl border border-border/40 bg-card/30 space-y-4"
            >
              <div className="flex gap-4">
                <div className="font-mono text-xs font-bold text-muted-foreground/60 mt-1">Q{i+1}</div>
                <div className="space-y-4 flex-1">
                  <p className="font-semibold text-sm leading-relaxed">{item.question}</p>
                  
                  <div className="p-4 rounded-xl bg-muted/30 border border-border/40 space-y-2">
                    <label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Your Answer</label>
                    <p className="text-sm italic text-foreground/80">"{item.user_answer}"</p>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-brand-500/5 border border-brand-500/10 space-y-2">
                      <label className="text-[10px] uppercase font-bold text-brand-500 tracking-wider">Analysis</label>
                      <p className="text-sm text-muted-foreground">{item.evaluation}</p>
                    </div>
                    <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/10 space-y-2">
                      <label className="text-[10px] uppercase font-bold text-emerald-500 tracking-wider">Ideal Response</label>
                      <p className="text-sm text-muted-foreground">{item.ideal_answer}</p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <div className="flex justify-center pt-8">
        <Button onClick={() => router.push('/dashboard/interview-prep')} size="lg" className="h-14 px-12 group">
           Analyze Another Job
           <ArrowLeft className="ml-2 w-4 h-4 rotate-180 group-hover:translate-x-1 transition-transform" />
        </Button>
      </div>
    </div>
  );
}
