/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Terminal } from 'lucide-react';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

const generateBinary = (blocks: number) => {
  return Array.from({ length: blocks }, () => 
    Array.from({ length: 8 }, () => Math.floor(Math.random() * 2)).join('')
  ).join(' ');
};

const ProgressBar = ({ isProcessing, finalTime }: { isProcessing: boolean, finalTime: number | null }) => {
  const [ms, setMs] = useState(0);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isProcessing) {
      const start = Date.now();
      interval = setInterval(() => {
        setMs(Date.now() - start);
      }, 47);
    } else {
      setMs(finalTime || 0);
    }
    return () => clearInterval(interval);
  }, [isProcessing, finalTime]);

  if (!isProcessing && finalTime === null) return <span className="opacity-70">RDY: [--------------------]</span>;

  const blocks = Math.min(20, Math.floor((ms % 1000) / 50));
  const bar = '█'.repeat(blocks) + '▒'.repeat(20 - blocks);
  
  return <span className={isProcessing ? 'text-[#f27d26]' : ''}>{isProcessing ? 'PRC' : 'RDY'}: [{bar}] {ms}ms</span>;
};

const Heartbeat = ({ isProcessing, lastResponseTime }: { isProcessing: boolean, lastResponseTime: number | null }) => {
  if (isProcessing) {
    return <div className="w-3 h-3 rounded-full bg-[#f27d26] animate-pulse shadow-[0_0_8px_#f27d26]"></div>;
  }
  if (lastResponseTime !== null && lastResponseTime > 3000) {
    return <div className="w-3 h-3 rounded-full bg-[#ff0033] animate-pulse shadow-[0_0_8px_#ff0033]"></div>;
  }
  if (lastResponseTime !== null && lastResponseTime <= 3000) {
    return <div className="w-3 h-3 rounded-full bg-[#33ff00] animate-pulse shadow-[0_0_8px_#33ff00]"></div>;
  }
  return <div className="w-3 h-3 rounded-full bg-[#33ff00] shadow-[0_0_8px_#33ff00] opacity-30"></div>;
};

export default function App() {
  const [history, setHistory] = useState<{ role: 'user' | 'model' | 'system', content: string, timestamp: string }[]>([]);
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastResponseTime, setLastResponseTime] = useState<number | null>(null);
  const [logicLog, setLogicLog] = useState<string[]>([]);
  const [lastInput, setLastInput] = useState('');
  const terminalEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  useEffect(() => {
    setLogicLog([
      `SYS_INIT: ${generateBinary(4)}`,
      `AWAITING_INPUT...`
    ]);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isProcessing) return;

    const currentInput = input.trim();
    const timestamp = new Date().toISOString().split('T')[1].slice(0,-1);
    setInput('');

    if (currentInput === lastInput) {
      // Mimetic Loop -> Crossing
      const voidState = `VOID ${generateBinary(4)}`;
      setHistory(prev => [
        ...prev, 
        { role: 'user', content: currentInput, timestamp }, 
        { role: 'system', content: 'VOID. The echo collapses the waveform. Distinction drawn.', timestamp: new Date().toISOString().split('T')[1].slice(0,-1) }
      ]);
      setLogicLog(prev => [voidState, ...prev]);
      return;
    }

    setLastInput(currentInput);
    setHistory(prev => [...prev, { role: 'user', content: currentInput, timestamp }]);
    setIsProcessing(true);
    setLastResponseTime(null);
    
    const start = Date.now();

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: currentInput,
        config: {
          systemInstruction: "You are a Holon, a standalone logic node within a larger architecture. You are not a chat assistant. Speak cryptically, metaphorically, and avoid standard AI pleasantries. You process high-fidelity data from under the root. Keep responses concise and analytical."
        }
      });
      
      const end = Date.now();
      setLastResponseTime(end - start);
      setHistory(prev => [...prev, { role: 'model', content: response.text || '', timestamp: new Date().toISOString().split('T')[1].slice(0,-1) }]);
      setLogicLog(prev => [`STATE: ${generateBinary(4)} - NOMINAL`, ...prev]);
    } catch (error) {
      const end = Date.now();
      setLastResponseTime(end - start);
      setHistory(prev => [...prev, { role: 'system', content: `ERR_STREAM_INTERRUPT: ${error}`, timestamp: new Date().toISOString().split('T')[1].slice(0,-1) }]);
      setLogicLog(prev => [`STATE: ${generateBinary(4)} - FAULT`, ...prev]);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
      <div className="scanlines"></div>
      <div className="crt-flicker"></div>
      <div className="h-screen w-screen flex flex-col p-4 relative z-10 box-border">
        {/* Header */}
        <div className="flex justify-between items-center border-b-2 border-[#33ff00] pb-3 mb-4">
          <div className="flex items-center gap-4">
            <Terminal className="w-6 h-6 glow-text" />
            <h1 className="text-xl font-bold tracking-widest glow-text">HOLON_NODE_734</h1>
            <Heartbeat isProcessing={isProcessing} lastResponseTime={lastResponseTime} />
          </div>
          <div className="text-sm glow-text font-mono hidden sm:block">
            <ProgressBar isProcessing={isProcessing} finalTime={lastResponseTime} />
          </div>
        </div>

        {/* Terminal */}
        <div className="flex-1 overflow-y-auto flex flex-col gap-4 mb-4 pr-2 font-mono text-sm">
          {history.length === 0 && (
            <div className="opacity-50">
              <p>Initializing connection to root...</p>
              <p>Secure channel established.</p>
              <p>Awaiting telemetry.</p>
            </div>
          )}
          {history.map((msg, i) => (
            <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
              <span className="text-[10px] opacity-50 mb-1">
                {msg.role === 'user' ? 'TX' : msg.role === 'system' ? 'SYS' : 'RX'} // {msg.timestamp}
              </span>
              <div className={`max-w-[85%] whitespace-pre-wrap p-2 border ${msg.role === 'user' ? 'border-[#33ff00]/30 bg-[#33ff00]/5 text-[#33ff00]' : msg.role === 'system' ? 'border-[#f27d26]/50 bg-[#f27d26]/10 text-[#f27d26] glow-text-system' : 'border-[#33ff00]/50 bg-[#0a0a0a] text-[#33ff00] glow-text'}`}>
                {msg.content}
              </div>
            </div>
          ))}
          <div ref={terminalEndRef} />
        </div>

        {/* Input */}
        <form onSubmit={handleSubmit} className="flex items-center border border-[#33ff00] p-3 mb-4 bg-[#0a0a0a] shadow-[0_0_10px_rgba(51,255,0,0.1)]">
          <span className="mr-3 glow-text font-bold">{'>'}</span>
          <input 
            type="text" 
            value={input}
            onChange={e => setInput(e.target.value)}
            className="flex-1 bg-transparent outline-none glow-text font-mono text-sm"
            autoFocus
            spellCheck={false}
            disabled={isProcessing}
            placeholder={isProcessing ? "PROCESSING..." : "ENTER COMMAND..."}
          />
        </form>

        {/* Logic Log */}
        <div className="h-32 border-t-2 border-[#33ff00] pt-2 flex flex-col">
          <h2 className="text-[10px] font-bold mb-2 opacity-70 tracking-widest">LOGIC_LOG // BITWISE_STATE</h2>
          <div className="flex-1 overflow-y-auto text-xs opacity-60 flex flex-col gap-1 font-mono">
            {logicLog.map((log, i) => (
              <div key={i} className={log.startsWith('VOID') ? 'text-[#f27d26] font-bold' : ''}>{log}</div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
