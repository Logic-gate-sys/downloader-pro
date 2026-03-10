"use client";
import { motion } from 'framer-motion';
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

interface ProcessingProps {
  status: 'idle' | 'processing' | 'completed' | 'error';
  progress: number;
  message: string;
}

export function ProcessingOverlay({ status, progress, message }: ProcessingProps) {
  if (status === 'idle') return null;

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/80 backdrop-blur-xl p-6"
    >
      <div className="w-full max-w-md bg-[#0f1115] border border-white/10 p-8 rounded-3xl shadow-2xl text-center">
        
        {/* Animated Icon State */}
        <div className="flex justify-center mb-6">
          {status === 'processing' && (
            <Loader2 className="w-12 h-12 text-brand-primary animate-spin" />
          )}
          {status === 'completed' && (
            <CheckCircle2 className="w-12 h-12 text-green-400 animate-bounce" />
          )}
          {status === 'error' && (
            <AlertCircle className="w-12 h-12 text-red-500" />
          )}
        </div>

        <h3 className="text-xl font-bold text-white mb-2">
          {status === 'completed' ? 'Extraction Ready!' : 'Processing Media'}
        </h3>
        <p className="text-slate-400 text-sm mb-8">{message}</p>

        {/* Progress Bar Container */}
        <div className="relative h-2 w-full bg-white/5 rounded-full overflow-hidden mb-4">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            className="absolute top-0 left-0 h-full bg-gradient-to-r from-brand-primary to-accent"
          />
        </div>
        
        <div className="flex justify-between text-[10px] font-mono text-slate-500 uppercase tracking-widest">
          <span>{progress}% Optimized</span>
          <span>{status === 'processing' ? 'Encrypting...' : 'Verified'}</span>
        </div>

        {status === 'completed' && (
          <button className="w-full mt-8 bg-white text-black py-4 rounded-xl font-bold hover:bg-brand-primary transition-all">
            Download Final File
          </button>
        )}
      </div>
    </motion.div>
  );
}