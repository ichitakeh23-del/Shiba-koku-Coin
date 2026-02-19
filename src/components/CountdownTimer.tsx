'use client';

import React from 'react';
import { useMarket } from '@/contexts/MarketContext';
import { Timer } from 'lucide-react';

export function CountdownTimer() {
    const { countdown, updateInterval } = useMarket();

    // Calculate the progress (0 to 1)
    const totalSeconds = updateInterval / 1000;
    const progress = countdown / totalSeconds;
    const circumference = 2 * Math.PI * 40; // radius = 40
    const strokeDashoffset = circumference * (1 - progress);

    return (
        <div className="h-full flex flex-col items-center justify-center">
            <div className="relative w-24 h-24">
                {/* Background circle */}
                <svg className="w-full h-full transform -rotate-90">
                    <circle
                        cx="48"
                        cy="48"
                        r="40"
                        fill="none"
                        stroke="rgba(255,255,255,0.1)"
                        strokeWidth="6"
                    />
                    {/* Progress circle */}
                    <circle
                        cx="48"
                        cy="48"
                        r="40"
                        fill="none"
                        stroke="url(#timerGradient)"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        className="transition-all duration-100"
                    />
                    <defs>
                        <linearGradient id="timerGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#a855f7" />
                            <stop offset="100%" stopColor="#ec4899" />
                        </linearGradient>
                    </defs>
                </svg>

                {/* Center content */}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-bold text-white">{countdown}</span>
                    <span className="text-xs text-white/50">秒</span>
                </div>
            </div>

            <div className="flex items-center gap-2 mt-3 text-white/50 text-xs">
                <Timer className="w-3.5 h-3.5" />
                <span>次の更新まで</span>
            </div>
        </div>
    );
}
