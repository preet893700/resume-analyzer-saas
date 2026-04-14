'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { 
  CheckCircle, 
  HelpCircle, 
  Target, 
  ArrowRight,
  MessageSquare,
  Sparkles
} from 'lucide-react';
import { Button } from '../../../../components/ui/button';
import { useEffect, useState } from 'react';

export default function InterviewReportPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const analysisId = searchParams.get('id');
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    const saved = localStorage.getItem('last_interview_analysis');
    if (saved) {
      setData(JSON.parse(saved));
    }
  }, []);

  if (!data) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold">Question Bank Ready</h1>
          <p className="text-muted-foreground mt-1">
            We've generated {data.overall_questions.length + data.missing_skill_questions.length} tailored questions for your interview.
          </p>
        </div>
        <Button onClick={() => router.push(`/dashboard/interview-prep/chat?id=${analysisId}`)} size="lg" className="h-12 px-8">
          Start Mock Interview <ArrowRight className="ml-2 w-4 h-4" />
        </Button>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Overall Questions */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
          className="p-6 rounded-2xl border border-border/60 bg-card/50 space-y-4">
          <div className="flex items-center gap-2 text-brand-500 font-semibold">
            <HelpCircle className="w-5 h-5" />
            <h3>Core Interview Questions</h3>
          </div>
          <ul className="space-y-3">
            {data.overall_questions.map((q: string, i: number) => (
              <li key={i} className="text-sm flex gap-3 text-muted-foreground">
                <span className="text-brand-500 font-bold">{i + 1}.</span> {q}
              </li>
            ))}
          </ul>
        </motion.div>

        {/* Missing Skill Questions */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
          className="p-6 rounded-2xl border border-brand-500/20 bg-brand-500/5 space-y-4">
          <div className="flex items-center gap-2 text-brand-500 font-semibold">
            <Target className="w-5 h-5" />
            <h3>Targeted Skill Gap Questions</h3>
          </div>
          <ul className="space-y-3">
            {data.missing_skill_questions.map((q: string, i: number) => (
              <li key={i} className="text-sm flex gap-3 text-brand-600">
                <span className="text-brand-500 font-bold">{i + 1}.</span> {q}
              </li>
            ))}
          </ul>
        </motion.div>
      </div>

      {/* Skill Gap Analysis */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
        className="p-6 rounded-2xl border border-border/60 bg-card/50">
        <div className="flex items-center gap-2 mb-6 font-semibold">
          <Sparkles className="w-5 h-5 text-amber-500" />
          <h3>AI Skill Gap Analysis</h3>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.skill_gap_analysis.map((item: any, i: number) => (
            <div key={i} className="p-4 rounded-xl bg-muted/40 border border-border/40 hover:border-brand-500/30 transition-colors">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-sm">{item.skill}</span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                  item.gap_type === 'missing' ? 'bg-destructive/10 text-destructive' : 'bg-amber-100 text-amber-700'
                }`}>
                  {item.gap_type}
                </span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{item.context}</p>
            </div>
          ))}
        </div>
      </motion.div>

      <div className="p-10 rounded-3xl bg-gradient-to-br from-brand-500/10 via-brand-500/5 to-transparent border border-brand-500/20 text-center space-y-4">
        <h2 className="text-xl font-bold">Ready to practice?</h2>
        <p className="text-muted-foreground text-sm max-w-lg mx-auto">
          Our AI recruiter will ask you these questions one by one. You can type your answers, and we'll provide a detailed evaluation at the end.
        </p>
        <Button onClick={() => router.push(`/dashboard/interview-prep/chat?id=${analysisId}`)} size="lg" className="h-12 px-10">
          <MessageSquare className="mr-2 w-4 h-4" /> Start Mock Interview Session
        </Button>
      </div>
    </div>
  );
}
