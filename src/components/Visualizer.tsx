
import React from 'react';

interface VisualizerProps {
  isActive: boolean;
}

export const Visualizer: React.FC<VisualizerProps> = ({ isActive }) => {
  return (
    <div className="flex items-end justify-center gap-1 h-8">
      {[...Array(5)].map((_, i) => (
        <div
          key={i}
          className={`w-1 bg-white transition-all duration-300 rounded-full ${
            isActive ? 'animate-pulse' : 'h-1 opacity-30'
          }`}
          style={{
            height: isActive ? `${20 + Math.random() * 60}%` : '4px',
            animationDelay: `${i * 0.1}s`,
          }}
        />
      ))}
    </div>
  );
};
