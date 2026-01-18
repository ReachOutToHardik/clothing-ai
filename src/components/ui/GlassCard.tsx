import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
    children: React.ReactNode;
    className?: string;
    intensity?: 'low' | 'medium' | 'high';
}

export const GlassCard: React.FC<GlassCardProps> = ({
    children,
    className,
    intensity = 'medium',
    ...props
}) => {
    const intensityStyles = {
        low: 'bg-white/[0.02] border-white/5 backdrop-blur-sm',
        medium: 'bg-black/40 border-white/10 backdrop-blur-md',
        high: 'bg-black/60 border-white/20 backdrop-blur-xl',
    };

    return (
        <div
            className={cn(
                'rounded-3xl border shadow-xl transition-all duration-500',
                intensityStyles[intensity],
                className
            )}
            {...props}
        >
            {children}
        </div>
    );
};
