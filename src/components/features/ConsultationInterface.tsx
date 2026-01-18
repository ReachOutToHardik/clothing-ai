import React, { useEffect, useState } from 'react';
import { GlassCard } from '../ui/GlassCard';
import { Transcription } from '../../types';
import { Visualizer } from '../Visualizer';

interface ConsultationInterfaceProps {
    transcriptions: Transcription[];
    isAiThinking: boolean;
    error: string | null;
    onEndCall: () => void;
    onToggleCamera: () => void;
}

export const ConsultationInterface: React.FC<ConsultationInterfaceProps> = ({
    transcriptions,
    isAiThinking,
    error,
    onEndCall,
    onToggleCamera
}) => {
    const [displayedText, setDisplayedText] = useState<{ text: string, isModel: boolean } | null>(null);

    useEffect(() => {
        if (transcriptions.length > 0) {
            const last = transcriptions[transcriptions.length - 1];
            setDisplayedText({ text: last.text, isModel: last.isModel });

            // Auto-clear subtitles after inaction (cinematic feel)
            const timer = setTimeout(() => {
                // Optional: fade out text if desired, for now we keep the last spoken line until new one
                // setDisplayedText(null); 
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, [transcriptions]);

    return (
        <div className="relative z-20 h-full w-full flex flex-col justify-between p-6 md:p-12 pointer-events-none">
            {/* Top Bar (Status) */}
            <div className="flex justify-between items-start pointer-events-auto">
                <div className="flex flex-col">
                    <span className="text-xl font-serif tracking-widest text-white/90 drop-shadow-lg">Elysian</span>
                    <div className="flex items-center gap-2 mt-1">
                        <span className={`h-1.5 w-1.5 rounded-full ${isAiThinking ? 'bg-white animate-ping' : 'bg-green-500/50'}`} />
                        <span className="text-[10px] tracking-[0.2em] uppercase text-white/50">{isAiThinking ? 'Processing...' : 'Live'}</span>
                    </div>
                </div>

                {/* Visualizer - Minimal */}
                <div className="opacity-80">
                    <Visualizer isActive={isAiThinking} />
                </div>
            </div>

            {/* Center/Bottom - Cinematic Subtitles */}
            <div className="flex-1 flex flex-col items-center justify-end pb-24 gap-4">
                {error && (
                    <GlassCard className="p-3 border-red-500/20 bg-red-500/10 mb-4 animate-fade-in pointer-events-auto">
                        <p className="text-xs text-red-200">{error}</p>
                    </GlassCard>
                )}

                {/* The Subtitle Container */}
                {displayedText && (
                    <div key={displayedText.text} className="animate-slide-up max-w-2xl w-full text-center">
                        <div className="inline-block px-6 py-4 rounded-3xl bg-black/40 backdrop-blur-md border border-white/5 shadow-2xl transition-all duration-300">
                            <p className={`text-lg md:text-2xl font-medium leading-relaxed tracking-tight ${displayedText.isModel ? 'font-serif text-white/95' : 'font-sans text-white/70 italic'}`}>
                                "{displayedText.text}"
                            </p>
                        </div>
                    </div>
                )}
            </div>

            {/* Bottom Controls */}
            <div className="absolute bottom-8 left-0 right-0 flex justify-center pointer-events-auto">
                <GlassCard className="flex items-center gap-6 px-8 py-3 rounded-full bg-black/30 hover:bg-black/50 transition-colors" intensity="low">
                    <button
                        onClick={onToggleCamera}
                        className="p-3 rounded-full hover:bg-white/10 transition-colors text-white/70 hover:text-white"
                        title="Switch Camera"
                    >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M20 10c0-4.418-3.582-8-8-8s-8 3.582-8 8m0 4c0 4.418 3.582 8 8 8s8-3.582 8-8m-4-4l4 4-4 4m-8-8l-4 4 4 4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </button>

                    <div className="h-6 w-[1px] bg-white/10" />

                    <button
                        onClick={onEndCall}
                        className="group p-3 rounded-full hover:bg-red-500/20 text-red-400 transition-colors"
                        title="End Session"
                    >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="group-hover:rotate-90 transition-transform">
                            <path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </button>
                </GlassCard>
            </div>
        </div>
    );
};
