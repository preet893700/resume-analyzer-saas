'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { SignInButton, SignUpButton, useAuth } from '@clerk/nextjs';
import {
  Zap,
  Target,
  BarChart2,
  Shield,
  ChevronRight,
  CheckCircle,
  ArrowRight,
  Layers,
  Brain,
  FileText,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { ThemeToggle } from '../components/ui/theme-toggle';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0 },
};

const stagger = {
  show: { transition: { staggerChildren: 0.1 } },
};

export default function LandingPage() {
  const { isSignedIn } = useAuth();

  return (
    <div className="min-h-screen bg-background relative overflow-x-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-brand-500/5 rounded-full blur-3xl" />
        <div className="absolute top-1/3 right-0 w-[400px] h-[400px] bg-emerald-500/5 rounded-full blur-3xl" />
      </div>

      {/* Nav */}
      <nav className="relative z-10 border-b border-border/40 bg-background/80 backdrop-blur-md sticky top-0">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <span className="font-display text-xl font-bold">ResumeIQ</span>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            {isSignedIn ? (
              <Button asChild>
                <Link href="/dashboard">Dashboard</Link>
              </Button>
            ) : (
              <>
                <SignInButton mode="modal">
                  <Button variant="ghost">Sign In</Button>
                </SignInButton>
                <SignUpButton mode="modal">
                  <Button>Get Started Free</Button>
                </SignUpButton>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 max-w-6xl mx-auto px-6 pt-24 pb-20 text-center">
        <motion.div
          variants={stagger}
          initial="hidden"
          animate="show"
          className="space-y-6"
        >
          <motion.div variants={fadeUp}>
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-500 text-sm font-medium mb-6">
              <Zap className="w-3.5 h-3.5" />
              AI-Powered Resume Intelligence
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            className="text-5xl md:text-7xl font-display font-bold leading-tight"
          >
            Land Your Dream Job{' '}
            <span className="gradient-text">Faster</span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed"
          >
            Upload your resume, paste a job description, and get instant AI-powered
            analysis with an ATS score, skill gap report, and actionable improvements.
          </motion.p>

          <motion.div
            variants={fadeUp}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4"
          >
            {isSignedIn ? (
              <Button asChild size="lg" className="h-12 px-8 text-base">
                <Link href="/dashboard/analyze">
                  Analyze My Resume
                  <ArrowRight className="ml-2 w-4 h-4" />
                </Link>
              </Button>
            ) : (
              <SignUpButton mode="modal">
                <Button size="lg" className="h-12 px-8 text-base">
                  Analyze My Resume Free
                  <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </SignUpButton>
            )}
            <Button variant="outline" size="lg" className="h-12 px-8 text-base" asChild>
              <a href="#how-it-works">See How It Works</a>
            </Button>
          </motion.div>
        </motion.div>

        {/* Mock score card */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.8 }}
          className="mt-16 relative"
        >
          <div className="max-w-2xl mx-auto glass-card rounded-2xl p-6 shadow-2xl border border-border/60">
            <div className="flex items-center justify-between mb-6">
              <div className="text-left">
                <p className="text-sm text-muted-foreground">Resume Score</p>
                <p className="text-3xl font-display font-bold text-brand-500">84</p>
                <p className="text-xs text-muted-foreground">Senior Frontend Engineer at Stripe</p>
              </div>
              <div className="w-20 h-20">
                <svg viewBox="0 0 36 36" className="transform -rotate-90">
                  <circle cx="18" cy="18" r="16" fill="none" stroke="hsl(var(--muted))" strokeWidth="3" />
                  <circle
                    cx="18" cy="18" r="16" fill="none"
                    stroke="hsl(var(--primary))" strokeWidth="3"
                    strokeDasharray="100" strokeDashoffset="16"
                    strokeLinecap="round"
                    className="score-ring"
                  />
                </svg>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: 'Skill Match', value: '76%', color: 'text-brand-500' },
                { label: 'ATS Score', value: '88%', color: 'text-amber-400' },
                { label: 'Exp. Gap', value: '−1yr', color: 'text-blue-400' },
              ].map((item) => (
                <div key={item.label} className="text-center p-3 bg-muted/40 rounded-xl">
                  <p className={`text-xl font-bold font-mono ${item.color}`}>{item.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{item.label}</p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="relative z-10 max-w-6xl mx-auto px-6 py-24">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
            How It Works
          </h2>
          <p className="text-muted-foreground text-lg">Three steps to a better resume</p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              step: '01',
              icon: FileText,
              title: 'Upload Your Resume',
              desc: 'Upload PDF/DOCX or fill in the structured form. We parse and extract your skills, experience, and roles.',
            },
            {
              step: '02',
              icon: Target,
              title: 'Paste Job Description',
              desc: 'Add the job posting you\'re targeting. Our engine compares your profile against the requirements.',
            },
            {
              step: '03',
              icon: BarChart2,
              title: 'Get Your AI Report',
              desc: 'Receive a detailed score, skill gap analysis, ATS compatibility rating, and actionable suggestions.',
            },
          ].map((item, i) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
              className="relative p-6 rounded-2xl border border-border/60 bg-card/50 backdrop-blur-sm"
            >
              <div className="absolute top-4 right-4 font-mono text-5xl font-bold text-border/60">
                {item.step}
              </div>
              <div className="w-12 h-12 bg-brand-500/10 rounded-xl flex items-center justify-center mb-4">
                <item.icon className="w-6 h-6 text-brand-500" />
              </div>
              <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="relative z-10 max-w-6xl mx-auto px-6 py-24 border-t border-border/40">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
            Everything You Need
          </h2>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { icon: Brain, title: 'AI Analysis', desc: 'Multi-LLM fallback ensures 99.9% uptime for suggestions' },
            { icon: BarChart2, title: 'ATS Score', desc: 'Know if your resume will pass automated screening' },
            { icon: Target, title: 'Skill Gap', desc: 'See exactly which skills you need to acquire' },
            { icon: Shield, title: 'Secure', desc: 'JWT auth, encrypted data, no resume storage after parsing' },
          ].map((f) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              className="p-5 rounded-xl border border-border/40 hover:border-brand-500/40 transition-colors"
            >
              <f.icon className="w-8 h-8 text-brand-500 mb-3" />
              <h3 className="font-semibold mb-1">{f.title}</h3>
              <p className="text-sm text-muted-foreground">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 max-w-4xl mx-auto px-6 py-24 text-center">
        <div className="p-12 rounded-3xl bg-gradient-to-br from-brand-500/10 via-emerald-500/5 to-transparent border border-brand-500/20">
          <h2 className="text-3xl md:text-5xl font-display font-bold mb-4">
            Ready to land that role?
          </h2>
          <p className="text-muted-foreground text-lg mb-8">
            Join thousands of job seekers who improved their resume match rate.
          </p>
          {isSignedIn ? (
            <Button asChild size="lg" className="h-12 px-10">
              <Link href="/dashboard/analyze">Start Analyzing Now</Link>
            </Button>
          ) : (
            <SignUpButton mode="modal">
              <Button size="lg" className="h-12 px-10">
                Start Free — No Card Required
                <ChevronRight className="ml-2 w-4 h-4" />
              </Button>
            </SignUpButton>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-border/40 py-10">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-brand-500" />
            <span className="font-display font-bold">ResumeIQ</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} ResumeIQ. Built with AI, for humans.
          </p>
        </div>
      </footer>
    </div>
  );
}