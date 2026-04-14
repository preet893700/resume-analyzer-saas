'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Sparkles,
  Loader2,
  AlertCircle,
  Briefcase,
  User,
} from 'lucide-react';
import { Button } from '../../../components/ui/button';
import { useApiClient } from '../../../hooks/useApiClient';

export default function InterviewPrepInputPage() {
  const router = useRouter();
  const api = useApiClient();
  const [jobDescription, setJobDescription] = useState('');
  const [userProfile, setUserProfile] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [companyName, setCompanyName] = useState('');

  const analysisMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/interview-prep/analyze', {
        job_description: jobDescription,
        user_profile: userProfile || undefined,
        job_title: jobTitle || undefined,
        company_name: companyName || undefined,
      });
      return res.data;
    },
    onSuccess: (data) => {
      toast.success('JD Analysis complete! Questions ready.');
      // Store in local storage or state to use in the report page
      localStorage.setItem('last_interview_analysis', JSON.stringify(data));
      router.push(`/dashboard/interview-prep/report?id=${data.analysis_id}`);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail || 'Failed to analyze JD');
    },
  });

  const canAnalyze = jobDescription.length >= 50;

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-display font-bold">Interview Preparation</h1>
        <p className="text-muted-foreground mt-1">
          Analyze a job description to generate custom interview questions and identify skill gaps.
        </p>
      </div>

      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-brand-500" /> Job Title
            </label>
            <input
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g. Senior Product Designer"
              className="w-full px-3 py-2 rounded-xl border border-border/60 bg-card/50 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/40"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-brand-500" /> Company Name
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Google"
              className="w-full px-3 py-2 rounded-xl border border-border/60 bg-card/50 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/40"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Job Description (Required)</label>
          <textarea
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the full job description here..."
            rows={10}
            className="w-full px-3 py-2 rounded-xl border border-border/60 bg-card/50 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/40 font-mono"
          />
          {jobDescription.length > 0 && jobDescription.length < 50 && (
            <div className="flex items-center gap-2 text-amber-400 text-sm">
              <AlertCircle className="w-4 h-4" /> Min 50 characters required
            </div>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium flex items-center gap-2">
            <User className="w-4 h-4 text-brand-500" /> Your Profile / Experience (Optional)
          </label>
          <textarea
            value={userProfile}
            onChange={(e) => setUserProfile(e.target.value)}
            placeholder="Paste your resume summary or key highlights to generate targeted 'Skill Gap' questions..."
            rows={6}
            className="w-full px-3 py-2 rounded-xl border border-border/60 bg-card/50 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/40"
          />
        </div>

        <Button
          onClick={() => analysisMutation.mutate()}
          disabled={!canAnalyze || analysisMutation.isPending}
          size="lg"
          className="w-full h-12 text-base font-semibold"
        >
          {analysisMutation.isPending ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Generating Interview Prep...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-2" />
              Start AI Analysis
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
