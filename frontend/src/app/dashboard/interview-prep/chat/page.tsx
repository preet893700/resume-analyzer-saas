'use client';

import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useMutation } from '@tanstack/react-query';
import { Send, Loader2, User, Brain, AlertCircle, CheckCircle } from 'lucide-react';
import { Button } from '../../../../components/ui/button';
import { useApiClient } from '../../../../hooks/useApiClient';
import { cn } from '../../../../lib/utils';

type Message = {
  role: 'ai' | 'user';
  content: string;
  isTyping?: boolean;
};

export default function InterviewChatPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const api = useApiClient();
  const analysisId = searchParams.get('id');
  
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isCompleted, setIsCompleted] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Start session mutation
  const startMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/interview-prep/start', { analysis_id: analysisId });
      return res.data;
    },
    onSuccess: (data) => {
      setSessionId(data.session_id);
      simulateAiResponse(data.first_question);
    },
  });

  // Answer mutation
  const answerMutation = useMutation({
    mutationFn: async (answer: string) => {
      const res = await api.post('/interview-prep/answer', {
        session_id: sessionId,
        answer: answer,
      });
      return res.data;
    },
    onSuccess: (data) => {
      if (data.completed) {
        setIsCompleted(true);
        simulateAiResponse("That was the last question! I'm now generating your final evaluation. Please wait a moment...");
        setTimeout(() => {
          router.push(`/dashboard/interview-prep/result?id=${sessionId}`);
        }, 3000);
      } else {
        simulateAiResponse(data.next_question);
      }
    },
  });

  const simulateAiResponse = (text: string) => {
    // Add typing placeholder
    const aiMessage: Message = { role: 'ai', content: '', isTyping: true };
    setMessages((prev) => [...prev, aiMessage]);

    let current = '';
    const interval = 20; // ms per char
    const words = text.split(' ');
    let wordIdx = 0;

    const timer = setInterval(() => {
      if (wordIdx < words.length) {
        current += words[wordIdx] + ' ';
        setMessages((prev) => {
          const last = [...prev];
          last[last.length - 1] = { role: 'ai', content: current, isTyping: true };
          return last;
        });
        wordIdx++;
      } else {
        clearInterval(timer);
        setMessages((prev) => {
          const last = [...prev];
          last[last.length - 1] = { role: 'ai', content: text, isTyping: false };
          return last;
        });
      }
    }, 50);
  };

  useEffect(() => {
    if (analysisId) {
      startMutation.mutate();
    }
  }, [analysisId]);

  const handleSend = () => {
    if (!inputValue.trim() || answerMutation.isPending) return;
    
    const userAnswer = inputValue.trim();
    setMessages((prev) => [...prev, { role: 'user', content: userAnswer }]);
    setInputValue('');
    answerMutation.mutate(userAnswer);
  };

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-12rem)] flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between px-2 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-brand-500 rounded-xl flex items-center justify-center shadow-lg shadow-brand-500/20">
            <Brain className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold">Interview Assistant</h1>
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Session
            </div>
          </div>
        </div>
      </div>

      {/* Chat Area */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 py-6 space-y-6 rounded-3xl border border-border/40 bg-card/30 backdrop-blur-sm scroll-smooth"
      >
        <AnimatePresence initial={false}>
          {messages.map((m, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.2 }}
              className={cn(
                "flex gap-3 max-w-[85%]",
                m.role === 'user' ? "ml-auto flex-row-reverse" : "mr-auto"
              )}
            >
              <div className={cn(
                "w-8 h-8 rounded-full shrink-0 flex items-center justify-center",
                m.role === 'ai' ? "bg-brand-500/10 text-brand-500" : "bg-muted text-muted-foreground"
              )}>
                {m.role === 'ai' ? <Brain className="w-4 h-4" /> : <User className="w-4 h-4" />}
              </div>
              <div className={cn(
                "px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-sm",
                m.role === 'ai' 
                  ? "bg-white dark:bg-zinc-900 border border-border/60 text-foreground rounded-tl-none" 
                  : "bg-brand-500 text-white rounded-tr-none"
              )}>
                {m.content}
                {m.isTyping && m.content === '' && (
                  <div className="flex gap-1 h-4 items-center">
                    <span className="w-1 h-1 bg-brand-500 rounded-full animate-bounce" />
                    <span className="w-1 h-1 bg-brand-500 rounded-full animate-bounce delay-75" />
                    <span className="w-1 h-1 bg-brand-500 rounded-full animate-bounce delay-150" />
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Input Area */}
      <div className="relative shrink-0">
        <textarea
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          disabled={isCompleted || startMutation.isPending || answerMutation.isPending}
          placeholder={isCompleted ? "Session completed..." : "Type your answer here..."}
          rows={3}
          className="w-full px-5 py-4 pr-16 rounded-3xl border border-border/60 bg-card/80 backdrop-blur-md text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 resize-none transition-all placeholder:text-muted-foreground"
        />
        <Button
          onClick={handleSend}
          disabled={!inputValue.trim() || isCompleted || answerMutation.isPending}
          className="absolute right-4 bottom-4 w-10 h-10 rounded-2xl p-0 flex items-center justify-center"
        >
          {answerMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </Button>
      </div>
    </div>
  );
}
