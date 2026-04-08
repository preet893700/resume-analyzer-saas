'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Upload,
  FileText,
  Sparkles,
  X,
  ChevronRight,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Button } from '../../../components/ui/button';
// import { api } from '../../../lib/api';
import { useApiClient } from '../../../hooks/useApiClient';
import { cn } from '../../../lib/utils';

export default function AnalyzePage() {
  const router = useRouter();
  const api = useApiClient();
  const [step, setStep] = useState<1 | 2>(1);
  const [resumeId, setResumeId] = useState<string | null>(null);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [companyName, setCompanyName] = useState('');

  // Upload mutation
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append('file', file);
      const res = await api.post('/resumes/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data;
    },
    onSuccess: (data) => {
      setResumeId(data.resume_id);
      setStep(2);
      toast.success('Resume uploaded and parsed successfully!');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail || 'Failed to upload resume');
    },
  });

  // Analysis mutation
  const analysisMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/analyses', {
        resume_id: resumeId,
        job_description: jobDescription,
        job_title: jobTitle || undefined,
        company_name: companyName || undefined,
      });
      return res.data;
    },
    onSuccess: (data) => {
      toast.success('Analysis started! Redirecting to report...');
      router.push(`/dashboard/reports/${data.analysis_id}`);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.detail || 'Failed to start analysis');
    },
  });

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      setResumeFile(file);
      uploadMutation.mutate(file);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
    disabled: uploadMutation.isPending,
  });

  const canAnalyze = resumeId && jobDescription.length >= 50;

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-display font-bold">Analyze Your Resume</h1>
        <p className="text-muted-foreground mt-1">
          Upload your resume and paste a job description to get your AI-powered match report
        </p>
      </div>

      {/* Progress steps */}
      <div className="flex items-center gap-3">
        {[
          { n: 1, label: 'Upload Resume' },
          { n: 2, label: 'Add Job Description' },
        ].map((s, i) => (
          <div key={s.n} className="flex items-center gap-3">
            <div className={cn(
              'flex items-center gap-2',
              step >= s.n ? 'text-foreground' : 'text-muted-foreground'
            )}>
              <div className={cn(
                'w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all',
                step > s.n
                  ? 'bg-brand-500 border-brand-500 text-white'
                  : step === s.n
                  ? 'border-brand-500 text-brand-500'
                  : 'border-border text-muted-foreground'
              )}>
                {step > s.n ? '✓' : s.n}
              </div>
              <span className="text-sm font-medium">{s.label}</span>
            </div>
            {i < 1 && <ChevronRight className="w-4 h-4 text-muted-foreground" />}
          </div>
        ))}
      </div>

      {/* Step 1: Resume Upload */}
      <div
        {...getRootProps()}
        className={cn(
          'relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-200',
          isDragActive
            ? 'border-brand-500 bg-brand-500/5'
            : resumeFile
            ? 'border-brand-500/50 bg-brand-500/5'
            : 'border-border/60 hover:border-brand-500/40 hover:bg-muted/30',
          uploadMutation.isPending && 'opacity-60 cursor-not-allowed'
        )}
      >
        <input {...getInputProps()} />

        <AnimatePresence mode="wait">
          {uploadMutation.isPending ? (
            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <Loader2 className="w-10 h-10 text-brand-500 mx-auto mb-3 animate-spin" />
              <p className="font-medium">Parsing your resume...</p>
              <p className="text-sm text-muted-foreground mt-1">Extracting skills and experience</p>
            </motion.div>
          ) : resumeFile && resumeId ? (
            <motion.div key="success" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
              <div className="w-12 h-12 bg-brand-500/10 rounded-full flex items-center justify-center mx-auto mb-3">
                <FileText className="w-6 h-6 text-brand-500" />
              </div>
              <p className="font-medium text-brand-500">{resumeFile.name}</p>
              <p className="text-sm text-muted-foreground mt-1">
                {(resumeFile.size / 1024).toFixed(0)} KB · Parsed successfully
              </p>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setResumeFile(null);
                  setResumeId(null);
                  setStep(1);
                }}
                className="mt-3 text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
              >
                <X className="w-3 h-3" /> Remove
              </button>
            </motion.div>
          ) : (
            <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <Upload className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="font-medium">
                {isDragActive ? 'Drop your resume here' : 'Drag & drop your resume'}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                PDF or DOCX · Max 10MB
              </p>
              <Button variant="outline" size="sm" className="mt-4" onClick={(e) => e.stopPropagation()}>
                Browse Files
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Step 2: Job Description */}
      <AnimatePresence>
        {step === 2 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">Job Title</label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. Senior Frontend Engineer"
                  className="w-full px-3 py-2 rounded-xl border border-border/60 bg-card/50 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/60 placeholder:text-muted-foreground"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Company Name</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. Stripe"
                  className="w-full px-3 py-2 rounded-xl border border-border/60 bg-card/50 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/60 placeholder:text-muted-foreground"
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-1.5 block">
                Job Description
                <span className="text-muted-foreground font-normal ml-2">
                  ({jobDescription.length} chars · min 50)
                </span>
              </label>
              <textarea
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the full job description here..."
                rows={12}
                className="w-full px-3 py-2 rounded-xl border border-border/60 bg-card/50 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500/60 placeholder:text-muted-foreground resize-none font-mono"
              />
            </div>

            {jobDescription.length > 0 && jobDescription.length < 50 && (
              <div className="flex items-center gap-2 text-amber-400 text-sm">
                <AlertCircle className="w-4 h-4" />
                Job description must be at least 50 characters
              </div>
            )}

            <Button
              onClick={() => analysisMutation.mutate()}
              disabled={!canAnalyze || analysisMutation.isPending}
              size="lg"
              className="w-full h-12 text-base"
            >
              {analysisMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Submitting analysis...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generate AI Analysis
                </>
              )}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}