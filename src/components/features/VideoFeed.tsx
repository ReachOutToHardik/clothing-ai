import React, { forwardRef } from 'react';

interface VideoFeedProps {
    isCalling: boolean;
    isConnecting: boolean;
    facingMode: 'user' | 'environment';
    videoRef: React.RefObject<HTMLVideoElement>;
    canvasRef: React.RefObject<HTMLCanvasElement>;
}

export const VideoFeed = forwardRef<HTMLVideoElement, VideoFeedProps>(({
    isCalling,
    isConnecting,
    facingMode,
    videoRef,
    canvasRef
}, _ref) => {
    return (
        <div className="absolute inset-0 z-0 overflow-hidden bg-black">
            <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover transition-all duration-1000 ease-in-out
          ${isCalling ? 'opacity-100 scale-100 grayscale-0' : 'opacity-40 scale-105 grayscale-[0.5]'} 
          ${facingMode === 'user' ? 'scale-x-[-1]' : 'scale-x-[1]'}
        `}
            />
            <canvas ref={canvasRef} className="hidden" />

            {/* Cinematic overlay/vignette */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.6)_100%)] pointer-events-none" />
        </div>
    );
});

VideoFeed.displayName = 'VideoFeed';
