import React from 'react';
import { GlassCard } from '../ui/GlassCard';

interface LandingOverlayProps {
    onStart: () => void;
    isConnecting: boolean;
}

export const LandingOverlay: React.FC<LandingOverlayProps> = ({ onStart, isConnecting }) => {
    return (
        <div className="relative z-20 h-full w-full flex flex-col items-center justify-center p-6 text-center">
            <div className="mb-12 flex flex-col items-center">
                <h1 className="text-6xl md:text-8xl font-serif tracking-tight text-white mb-4 animate-fade-in">
                    Elysian
                </h1>
                <p className="text-sm md:text-base text-white/50 tracking-[0.3em] uppercase animate-slide-up">
                    Visual Style Architect
                </p>
            </div>

            <GlassCard className="p-1 max-w-md w-full animate-slide-up" style={{ animationDelay: '0.2s' }}>
                <div className="relative overflow-hidden rounded-[20px] bg-black/60 p-8 flex flex-col items-center">
                    <p className="mb-8 text-center text-sm md:text-base text-white/70 font-light leading-relaxed">
                        "Style is a way to say who you are without having to speak."
                    </p>

                    <button
                        onClick={onStart}
                        disabled={isConnecting}
                        className="group relative w-full overflow-hidden rounded-full bg-white px-8 py-4 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none"
                    >
                        <span className="relative z-10 flex items-center justify-center gap-2 text-xs font-bold tracking-[0.2em] uppercase text-black">
                            {isConnecting ? (
                                <>
                                    <span className="h-2 w-2 rounded-full bg-black/50 animate-ping" />
                                    Syncing...
                                </>
                            ) : (
                                'Initialize Session'
                            )}
                        </span>
                    </button>
                </div>
            </GlassCard>

            <p className="absolute bottom-8 text-[10px] text-white/20 tracking-[0.2em] uppercase">
                Powered by Gemini 2.0 Flash
            </p>
        </div>
    );
};
