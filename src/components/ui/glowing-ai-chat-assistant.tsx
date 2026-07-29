'use me';
'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Paperclip, Link, Code, Mic, Send, Info, Bot, X, Sparkles, HelpCircle, MessageSquare } from 'lucide-react';
import { FaqAccordion } from "@/components/ui/faq-chat-accordion";

const crisprFaqData = [
  {
    answer: "The MIT Specificity Score (Hsu et al. 2013) measures the uniqueness of a 20bp guide in the genome from 0-100. Scores >= 70 indicate high specificity with minimal off-target risks.",
    icon: "🧬",
    iconPosition: "right" as const,
    id: 1,
    question: "How is the MIT Specificity Score calculated?",
  },
  {
    answer: "SpCas9 requires a 5'-NGG PAM motif adjacent to your 20bp protospacer. SaCas9 uses 5'-NNGRRT, and Cas12a (Cpf1) uses a 5'-TTTV motif.",
    icon: "⚡",
    iconPosition: "left" as const,
    id: 2,
    question: "Which PAM motif should I select?",
  },
  {
    answer: "Click the 'Primers' button next to any guide in the candidate table to generate forward and reverse BbsI/BsmBI cloning oligos for vector insertion (PX459 / lentiCRISPRv2) as well as PCR screening primers.",
    id: 3,
    question: "How do I generate PCR & vector cloning primers?",
  },
  {
    answer: "WebGPU leverages native GPU pipelines (such as Snapdragon X Elite hardware acceleration) for 3D biomolecular structure rendering, automatically falling back to WebGL 2.0 on other devices.",
    icon: "💻",
    iconPosition: "right" as const,
    id: 4,
    question: "What is WebGPU 3D acceleration?",
  },
  {
    answer: "You can click 'Export XLS / FASTA' at the top header to download complete guide rankings, off-target alignment hits, and primer pairs in Excel or FASTA format.",
    id: 5,
    question: "Can I export my guide RNA results to Excel?",
  },
];

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

const FloatingAiAssistant = () => {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'faq'>('chat');
  const [message, setMessage] = useState('');
  const [charCount, setCharCount] = useState(0);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    {
      id: '1',
      sender: 'ai',
      text: "Hello! I am your CRISPR & Gene Editing AI Assistant. Ask me anything about gRNA design, off-target scoring, or select an FAQ topic below!",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const maxChars = 2000;
  const chatRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setMessage(value);
    setCharCount(value.length);
  };

  const handleSend = () => {
    if (message.trim()) {
      const userMsg: ChatMessage = {
        id: Date.now().toString(),
        sender: 'user',
        text: message.trim(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      
      setChatHistory(prev => [...prev, userMsg]);
      const currentQuery = message.trim();
      setMessage('');
      setCharCount(0);

      // Simulated Intelligent AI Response
      setTimeout(() => {
        let reply = "Analyzing target sequence and off-target profiles. Processing your request against CRISPOR scoring matrices.";
        const lower = currentQuery.toLowerCase();
        if (lower.includes('pam') || lower.includes('cas9')) {
          reply = "SpCas9 targets 5'-NGG motifs with high cleavage efficiency. For GC-rich regions, consider SaCas9 (5'-NNGRRT) or Cas12a (5'-TTTV).";
        } else if (lower.includes('primer') || lower.includes('clone') || lower.includes('vector')) {
          reply = "For vector cloning into PX459 or lentiCRISPRv2, add 5'-CACC to the forward guide and 5'-AAAC to the reverse complement guide for BbsI restriction overhangs.";
        } else if (lower.includes('mit') || lower.includes('score') || lower.includes('cfd')) {
          reply = "The MIT specificity score assesses off-target mismatches across the genome. Scores > 70 are considered optimal with minimal off-target risks.";
        }

        const aiMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setChatHistory(prev => [...prev, aiMsg]);
      }, 700);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory, activeTab]);

  // Close chat when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (chatRef.current && !chatRef.current.contains(target)) {
        if (target && !target.closest('.floating-ai-button')) {
          setIsChatOpen(false);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Floating 3D Glowing AI Logo Button */}
      <button 
        className={`floating-ai-button relative w-16 h-16 rounded-full flex items-center justify-center transition-all duration-500 transform cursor-pointer ${
          isChatOpen ? 'rotate-90 scale-105' : 'rotate-0 hover:scale-110'
        }`}
        onClick={() => setIsChatOpen(!isChatOpen)}
        style={{
          background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.9) 0%, rgba(168, 85, 247, 0.9) 100%)',
          boxShadow: '0 0 25px rgba(56, 189, 248, 0.6), 0 0 45px rgba(168, 85, 247, 0.4), 0 0 65px rgba(147, 51, 234, 0.3)',
          border: '2px solid rgba(255, 255, 255, 0.3)',
        }}
      >
        {/* 3D effect */}
        <div className="absolute inset-0 rounded-full bg-gradient-to-b from-white/30 to-transparent opacity-40 pointer-events-none"></div>
        
        {/* Inner glow */}
        <div className="absolute inset-0 rounded-full border-2 border-white/20 pointer-events-none"></div>
        
        {/* AI Icon */}
        <div className="relative z-10 text-white">
          {isChatOpen ? <X className="w-7 h-7" /> : <Bot className="w-8 h-8 text-white" />}
        </div>
        
        {/* Glowing animation */}
        <div className="absolute inset-0 rounded-full animate-ping opacity-25 bg-sky-400 pointer-events-none"></div>
      </button>

      {/* Merged Chat & FAQ Interface */}
      {isChatOpen && (
        <div 
          ref={chatRef}
          className="absolute bottom-20 right-0 w-[440px] max-w-[calc(100vw-32px)] transition-all duration-300 origin-bottom-right"
          style={{
            animation: 'popIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards',
          }}
        >
          <div className="relative flex flex-col rounded-3xl bg-slate-900/95 border border-sky-500/30 shadow-2xl backdrop-blur-3xl overflow-hidden text-slate-100">
            
            {/* Merged Header & Mode Selector */}
            <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-sky-500/20 bg-slate-950/80">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></div>
                <div>
                  <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                    CRISPR AI & FAQ Assistant <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                  </h3>
                  <p className="text-[11px] text-slate-400">CRISPOR Engine • PyTorch Models</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Tab Switcher */}
                <div className="flex p-0.5 rounded-xl bg-slate-800/80 border border-slate-700/60 text-xs">
                  <button
                    onClick={() => setActiveTab('chat')}
                    className={`px-2.5 py-1 rounded-lg font-semibold transition-colors flex items-center gap-1 ${
                      activeTab === 'chat' ? 'bg-sky-500 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <MessageSquare className="w-3 h-3" /> AI Chat
                  </button>
                  <button
                    onClick={() => setActiveTab('faq')}
                    className={`px-2.5 py-1 rounded-lg font-semibold transition-colors flex items-center gap-1 ${
                      activeTab === 'faq' ? 'bg-purple-500 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <HelpCircle className="w-3 h-3" /> FAQ
                  </button>
                </div>

                <button 
                  onClick={() => setIsChatOpen(false)}
                  className="p-1.5 rounded-full text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* TAB CONTENT 1: AI Chat View */}
            {activeTab === 'chat' && (
              <>
                {/* Chat History Container */}
                <div className="flex-1 p-4 max-h-[300px] min-h-[220px] overflow-y-auto space-y-3 scrollbar-thin">
                  {chatHistory.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                          msg.sender === 'user'
                            ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-slate-950 font-medium rounded-br-xs shadow-md'
                            : 'bg-slate-800/90 text-slate-200 border border-slate-700/60 rounded-bl-xs shadow-md'
                        }`}
                      >
                        {msg.text}
                      </div>
                      <span className="text-[10px] text-slate-500 mt-1 px-1">{msg.timestamp}</span>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input Textarea Section */}
                <div className="relative overflow-hidden border-t border-slate-800/80">
                  <textarea
                    value={message}
                    onChange={handleInputChange}
                    onKeyDown={handleKeyDown}
                    rows={3}
                    className="w-full px-5 py-3 bg-transparent border-none outline-none resize-none text-xs leading-relaxed text-slate-100 placeholder-slate-500"
                    placeholder="Ask AI about gRNA design, PAM sites, or off-target scoring..."
                    style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                  />
                </div>

                {/* Controls & Tools Bar */}
                <div className="px-4 pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      {/* Attachment Group */}
                      <div className="flex items-center gap-1 p-1 bg-slate-800/50 rounded-xl border border-slate-700/50">
                        <button title="Upload sequence file" className="p-1.5 text-slate-400 hover:text-sky-300 hover:bg-slate-700/50 rounded-lg transition-colors">
                          <Paperclip className="w-3.5 h-3.5" />
                        </button>
                        <button title="Add GenBank link" className="p-1.5 text-slate-400 hover:text-emerald-300 hover:bg-slate-700/50 rounded-lg transition-colors">
                          <Link className="w-3.5 h-3.5" />
                        </button>
                        <button title="Attach FASTA code" className="p-1.5 text-slate-400 hover:text-purple-300 hover:bg-slate-700/50 rounded-lg transition-colors">
                          <Code className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Voice Mic Button */}
                      <button title="Voice input" className="p-2 text-slate-400 hover:text-sky-300 hover:bg-slate-800/60 rounded-xl border border-slate-700/40 transition-colors">
                        <Mic className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-[11px] font-medium text-slate-500">
                        <span>{charCount}</span>/<span className="text-slate-400">{maxChars}</span>
                      </div>

                      {/* Send Button */}
                      <button 
                        onClick={handleSend}
                        className="p-2.5 bg-gradient-to-r from-sky-400 to-blue-500 hover:from-sky-300 hover:to-blue-400 text-slate-950 font-bold rounded-xl shadow-lg shadow-sky-500/20 active:scale-95 transition-all duration-200 cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Footer Info */}
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800/60 text-[10px] text-slate-500">
                    <div className="flex items-center gap-1.5">
                      <Info className="w-3 h-3 text-slate-400" />
                      <span>Press <kbd className="px-1 py-0.5 bg-slate-800 border border-slate-700 rounded text-slate-300 font-mono text-[10px]">Shift + Enter</kbd> for line</span>
                    </div>

                    <div className="flex items-center gap-1 text-emerald-400 font-medium">
                      <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping"></div>
                      <span>CRISPR AI Active</span>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* TAB CONTENT 2: FAQ Knowledge Base View */}
            {activeTab === 'faq' && (
              <div className="max-h-[380px] overflow-y-auto p-3">
                <FaqAccordion
                  data={crisprFaqData}
                  timestamp="CRISPR Knowledge Base • Instant Answers"
                  questionClassName="bg-slate-800/80 hover:bg-sky-950/40 text-slate-100 text-xs border border-slate-700/50"
                  answerClassName="bg-sky-950/90 text-sky-200 border border-sky-500/30 text-xs shadow-lg"
                />
              </div>
            )}

            {/* Glowing Accent Overlay */}
            <div 
              className="absolute inset-0 rounded-3xl pointer-events-none"
              style={{ 
                background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.05), transparent, rgba(168, 85, 247, 0.05))' 
              }}
            ></div>
          </div>
        </div>
      )}
      
      {/* CSS Animations */}
      <style jsx>{`
        @keyframes popIn {
          0% {
            opacity: 0;
            transform: scale(0.8) translateY(20px);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        
        .floating-ai-button:hover {
          box-shadow: 0 0 35px rgba(56, 189, 248, 0.8), 0 0 55px rgba(168, 85, 247, 0.6), 0 0 75px rgba(147, 51, 234, 0.4);
        }
      `}</style>
    </div>
  );
};

export { FloatingAiAssistant };
