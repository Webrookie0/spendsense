"use client";

import { useState, useRef, useEffect } from 'react';
import { useInsights, useCoach, useChat } from '@/hooks/useAI';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  citations?: { transaction_id: string; merchant: string; amount: number; date: string }[];
  timestamp: Date;
}

const SUGGESTED_PROMPTS = [
  "Am I spending too much on food this month?",
  "How much can I save this month?",
  "Find recurring subscriptions I don't use",
  "Which merchant did I spend the most on?",
  "Predict my next month's spending",
];

const QUICK_ACTIONS = [
  { label: "New Chat", icon: "add_circle" },
  { label: "History", icon: "history" },
  { label: "Templates", icon: "description" },
];

const CHAT_HISTORY = [
  "Budget planning for July",
  "Subscription analysis",
  "Food spending review",
];

export default function AiAssistantPage() {
  const { data: insightsData } = useInsights();
  const { data: coachData } = useCoach();
  const chatMutation = useChat();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const insights = insightsData?.insights ?? [];
  const suggestions = coachData?.suggestions ?? [];

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (messageText?: string) => {
    const text = messageText ?? input.trim();
    if (!text) return;

    const userMsg: ChatMessage = { role: 'user', content: text, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    try {
      const result = await chatMutation.mutateAsync(text);
      const assistantMsg: ChatMessage = {
        role: 'assistant',
        content: result.response,
        citations: result.citations ?? [],
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, assistantMsg]);
    } catch {
      const errorMsg: ChatMessage = {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMsg]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTextareaInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 128)}px`;
  };

  const severityColor: Record<string, string> = {
    high: 'text-error',
    medium: 'text-tertiary',
    low: 'text-secondary',
    info: 'text-primary',
  };

  const typeIcon: Record<string, string> = {
    leak: 'receipt_long',
    alert: 'warning',
    tip: 'lightbulb',
    prediction: 'online_prediction',
    savings: 'savings',
    spending_pattern: 'monitoring',
  };

  return (
    <div className="flex flex-col w-full h-[calc(100vh-64px)] bg-surface">
      {/* Search bar */}
      <div className="shrink-0 px-md lg:px-xl py-sm border-b border-outline-variant/20 bg-surface/50">
        <div className="relative max-w-2xl">
          <span className="material-symbols-outlined absolute left-sm top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
            search
          </span>
          <input
            className="w-full bg-surface-container-high/50 border border-outline-variant/20 rounded-xl py-2.5 pl-12 pr-md text-body-md text-on-surface placeholder:text-on-surface-variant/50 focus:ring-1 focus:ring-primary outline-none transition-all"
            placeholder="Search your financial data, transactions, insights..."
            type="text"
          />
        </div>
      </div>

      {/* Three-column layout */}
      <div className="flex flex-1 min-h-0">
        {/* Left Sidebar */}
        <aside className="hidden lg:flex flex-col w-64 min-w-0 bg-surface-container/20 border-r border-outline-variant/20 overflow-y-auto">
          <div className="p-md flex flex-col gap-sm">
            <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-widest px-sm mb-xs">Quick Actions</p>
            {QUICK_ACTIONS.map((action) => (
              <button
                key={action.label}
                className="flex items-center gap-sm px-md py-sm rounded-xl text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-all text-label-md"
              >
                <span className="material-symbols-outlined text-[20px] shrink-0">{action.icon}</span>
                <span className="truncate">{action.label}</span>
              </button>
            ))}
          </div>
          <div className="border-t border-outline-variant/20 mx-md my-sm"></div>
          <div className="p-md flex flex-col gap-sm">
            <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-widest px-sm mb-xs">Recent Chats</p>
            {CHAT_HISTORY.map((chat, i) => (
              <button
                key={i}
                className="flex items-center gap-sm px-md py-sm rounded-xl text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-all text-label-md text-left"
              >
                <span className="material-symbols-outlined text-[18px] shrink-0">chat</span>
                <span className="truncate">{chat}</span>
              </button>
            ))}
            <button className="flex items-center gap-sm px-md py-sm rounded-xl text-primary hover:bg-primary/10 transition-all text-label-md mt-xs">
              <span className="material-symbols-outlined text-[18px] shrink-0">expand_more</span>
              View all
            </button>
          </div>
        </aside>

        {/* Main Chat Area */}
        <main className="flex flex-col flex-1 min-w-0 bg-surface">
          <div ref={chatContainerRef} className="flex-1 overflow-y-auto px-md lg:px-xl py-lg scroll-smooth" id="chat-container">
            <div className="max-w-3xl mx-auto flex flex-col gap-lg">
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center min-h-[400px] gap-md text-center py-xl">
                  <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center mb-sm shadow-lg shadow-primary/5">
                    <span className="material-symbols-outlined text-primary text-[48px]">smart_toy</span>
                  </div>
                  <h3 className="font-headline-lg text-headline-lg text-on-surface">AI Financial Copilot</h3>
                  <p className="font-body-md text-body-md text-on-surface-variant max-w-[480px] leading-relaxed break-words">
                    This is your personal AI financial assistant. Ask me anything about your spending, budgets, subscriptions, or savings.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm mt-lg w-full max-w-[480px]">
                    {SUGGESTED_PROMPTS.slice(0, 4).map((prompt) => (
                      <button
                        key={prompt}
                        onClick={() => handleSend(prompt)}
                        className="bg-surface-container-low hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface text-label-md rounded-xl p-md text-left border border-outline-variant/10 transition-all break-words"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg, i) => (
                <div key={i} className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start gap-sm'}`}>
                  {msg.role === 'assistant' && (
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center shadow-sm shrink-0 mt-1">
                      <span className="material-symbols-outlined text-primary text-[20px]">smart_toy</span>
                    </div>
                  )}
                  <div className={`flex flex-col gap-sm ${msg.role === 'user' ? 'max-w-[75%]' : 'max-w-[80%]'}`}>
                    <div className={`rounded-2xl p-lg ${
                      msg.role === 'user'
                        ? 'bg-primary text-on-primary rounded-tr-sm shadow-md'
                        : 'bg-surface-container-low border border-outline-variant/20 text-on-surface rounded-tl-sm shadow-sm'
                    }`}>
                      <p className="text-body-md leading-relaxed whitespace-pre-wrap break-words">{msg.content}</p>
                    </div>

                    {msg.role === 'assistant' && msg.citations && msg.citations.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
                        {msg.citations.map((cit, ci) => (
                          <div key={ci} className="bg-surface-container rounded-xl p-sm border border-outline-variant/20 hover:border-primary/30 transition-all shadow-sm min-w-0">
                            <div className="flex justify-between items-start gap-sm">
                              <span className="font-label-sm text-label-sm text-on-surface-variant font-mono break-all">
                                {cit.transaction_id.substring(0, 8)}
                              </span>
                              <span className="font-label-sm text-label-sm text-on-surface-variant shrink-0">
                                {new Date(cit.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                              </span>
                            </div>
                            <div className="flex justify-between items-center mt-xs gap-sm">
                              <span className="font-label-md text-label-md text-on-surface font-semibold truncate">{cit.merchant}</span>
                              <span className="font-headline-md text-headline-md text-error shrink-0">-₹{cit.amount.toLocaleString()}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <span className="font-label-sm text-[10px] text-on-surface-variant/60 font-mono self-end shrink-0">
                      {msg.timestamp.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))}

              {chatMutation.isPending && (
                <div className="flex justify-start w-full gap-sm">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center shadow-sm shrink-0">
                    <span className="material-symbols-outlined text-primary text-[20px]">smart_toy</span>
                  </div>
                  <div className="bg-surface-container-low border border-outline-variant/20 rounded-2xl rounded-tl-sm px-lg py-md shadow-sm">
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 bg-on-surface-variant rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                      <div className="w-2 h-2 bg-on-surface-variant rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                      <div className="w-2 h-2 bg-on-surface-variant rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                    </div>
                  </div>
                </div>
              )}

              <div className="h-4 shrink-0"></div>
            </div>
          </div>

          {/* Input Area */}
          <div className="shrink-0 border-t border-outline-variant/20 bg-surface/80 backdrop-blur-2xl">
            <div className="max-w-3xl mx-auto px-md lg:px-xl py-md flex flex-col gap-sm">
              <div className="flex gap-sm overflow-x-auto no-scrollbar">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => handleSend(prompt)}
                    disabled={chatMutation.isPending}
                    className="shrink-0 bg-surface-container-low hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface text-label-md px-md py-sm rounded-xl border border-outline-variant/20 transition-all whitespace-nowrap shadow-sm disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <div className="relative flex items-end gap-sm bg-surface-container-low border border-outline-variant/30 rounded-2xl shadow-sm focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/50 transition-all">
                <textarea
                  ref={textareaRef}
                  className="w-full bg-transparent border-none focus:ring-0 text-body-md text-on-surface placeholder:text-on-surface-variant/50 resize-none py-sm px-md max-h-32 overflow-y-auto"
                  id="chat-input"
                  placeholder="Ask anything about your finances..."
                  rows={1}
                  value={input}
                  onChange={handleTextareaInput}
                  onKeyDown={handleKeyDown}
                  disabled={chatMutation.isPending}
                />
                <button
                  onClick={() => handleSend()}
                  disabled={chatMutation.isPending || !input.trim()}
                  className="mr-sm mb-sm p-sm bg-primary text-on-primary hover:bg-primary-fixed transition-colors rounded-xl h-10 w-10 flex items-center justify-center shrink-0 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  id="send-btn"
                >
                  <span className="material-symbols-outlined text-[20px]">send</span>
                </button>
              </div>
              <div className="text-center">
                <span className="text-label-sm text-on-surface-variant/50">AI can make mistakes. Verify important financial data.</span>
              </div>
            </div>
          </div>
        </main>

        {/* Right Insights Panel */}
        <aside className="hidden xl:flex flex-col w-80 shrink-0 bg-surface-container/20 border-l border-outline-variant/20 overflow-y-auto">
          <div className="p-md border-b border-outline-variant/20">
            <div className="flex items-center gap-sm">
              <span className="material-symbols-outlined text-primary text-[22px] shrink-0">psychology</span>
              <h2 className="font-headline-md text-headline-md text-on-surface">Insights</h2>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-md flex flex-col gap-md">
            {insights.length > 0 && (
              <div className="flex flex-col gap-sm">
                <p className="text-label-sm text-on-surface-variant uppercase tracking-widest">AI Analysis</p>
                {insights.slice(0, 3).map((insight: any) => (
                  <div key={insight.id} className="bg-surface-container-low rounded-xl p-md border border-outline-variant/10 hover:border-primary/20 transition-all shadow-sm">
                    <div className="flex items-start justify-between gap-sm mb-sm">
                      <span className={`text-label-sm uppercase tracking-widest break-words ${severityColor[insight.severity] ?? 'text-primary'}`}>
                        {insight.type ?? 'Insight'}
                      </span>
                      <span className={`material-symbols-outlined text-[18px] shrink-0 ${severityColor[insight.severity] ?? 'text-primary'}`}>
                        {typeIcon[insight.type] ?? 'lightbulb'}
                      </span>
                    </div>
                    <p className="text-body-md text-on-surface leading-relaxed break-words">{insight.description}</p>
                    <button
                      onClick={() => handleSend(`Tell me more about: ${insight.title}`)}
                      className="mt-sm text-label-sm text-primary hover:text-primary-fixed transition-colors flex items-center gap-xs"
                    >
                      Analyze pattern <span className="material-symbols-outlined text-[14px] shrink-0">arrow_forward</span>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {suggestions.length > 0 && (
              <div className="flex flex-col gap-sm">
                <p className="text-label-sm text-on-surface-variant uppercase tracking-widest">Coach Tips</p>
                {suggestions.slice(0, 3).map((sug: any, i: number) => (
                  <div key={i} className="bg-surface-container-low rounded-xl p-md border border-outline-variant/10 hover:border-secondary/20 transition-all shadow-sm">
                    <div className="flex items-start justify-between gap-sm mb-sm">
                      <span className="text-label-sm text-secondary uppercase tracking-widest">Opportunity</span>
                      <span className="material-symbols-outlined text-secondary text-[18px] shrink-0">savings</span>
                    </div>
                    <p className="text-body-md text-on-surface leading-relaxed break-words">{sug.description}</p>
                    {sug.potential_savings && (
                      <span className="text-label-sm text-secondary mt-sm block">Save ₹{sug.potential_savings.toLocaleString()}/mo</span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {insights.length === 0 && suggestions.length === 0 && (
              <div className="flex flex-col items-center justify-center flex-1 gap-sm text-on-surface-variant py-xl">
                <span className="material-symbols-outlined text-[40px] shrink-0">auto_awesome</span>
                <p className="text-center text-body-md break-words">Start chatting to get personalized insights and coaching tips.</p>
              </div>
            )}
          </div>

          <div className="p-md border-t border-outline-variant/20 mt-auto">
            <div className="flex items-center justify-between">
              <span className="text-label-sm text-on-surface-variant">AI Financial Copilot</span>
              <span className="flex items-center gap-xs text-secondary shrink-0">
                <span className="w-2 h-2 rounded-full bg-secondary animate-pulse"></span>
                <span className="text-label-sm">Active</span>
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
