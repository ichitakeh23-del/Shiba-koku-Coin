'use client';

import React, { useMemo, useState } from 'react';
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    ReferenceLine,
} from 'recharts';
import { useMarket } from '@/contexts/MarketContext';
import { formatCurrency } from '@/lib/utils';
import type { ComparisonPeriod } from '@/types';
import { PERIOD_LABELS, PERIOD_MS } from '@/types';
import { ChevronDown, TrendingUp, TrendingDown } from 'lucide-react';

export function PriceChart() {
    const { priceHistory, currentPrice } = useMarket();
    const [selectedPeriod, setSelectedPeriod] = useState<ComparisonPeriod>('previous');
    const [showDropdown, setShowDropdown] = useState(false);

    // Calculate price change for selected period
    const priceChange = useMemo(() => {
        if (priceHistory.length === 0) return { value: 0, percent: 0, basePrice: currentPrice };

        const now = Date.now();
        const targetTime = now - PERIOD_MS[selectedPeriod];

        // Find the closest data point to the target time
        let closestPoint = priceHistory[0];
        for (const point of priceHistory) {
            const pointTime = new Date(point.time).getTime();
            if (pointTime <= targetTime) {
                closestPoint = point;
            } else {
                break;
            }
        }

        const basePrice = closestPoint.price;
        const value = currentPrice - basePrice;
        const percent = basePrice > 0 ? ((currentPrice - basePrice) / basePrice) * 100 : 0;

        return { value, percent, basePrice };
    }, [priceHistory, currentPrice, selectedPeriod]);

    // Prepare chart data with color segments
    const chartData = useMemo(() => {
        return priceHistory.map((point, index) => {
            const prevPrice = index > 0 ? priceHistory[index - 1].price : point.price;
            const timestamp = new Date(point.time).getTime();
            return {
                ...point,
                timestamp,
                displayTime: new Date(point.time).toLocaleTimeString('ja-JP', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                }),
                color: point.price >= prevPrice ? '#22c55e' : '#ef4444',
                prevPrice,
            };
        });
    }, [priceHistory]);

    // Calculate Y-axis domain
    const yDomain = useMemo(() => {
        if (priceHistory.length === 0) return [9000, 11000];
        const prices = priceHistory.map((p) => p.price);
        const min = Math.min(...prices);
        const max = Math.max(...prices);
        const padding = (max - min) * 0.1 || 1000;
        return [Math.floor(min - padding), Math.ceil(max + padding)];
    }, [priceHistory]);

    const isPositive = priceChange.percent >= 0;

    return (
        <div className="h-full flex flex-col">
            {/* Header with price and period selector */}
            <div className="flex items-start justify-between mb-4">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <h2 className="text-sm font-medium text-white/60">Shiba-koku Coin</h2>
                        <span className="px-2 py-0.5 text-xs font-medium bg-amber-500/20 text-amber-400 rounded-full">
                            1C
                        </span>
                    </div>
                    <div className="text-3xl font-bold text-white">
                        {formatCurrency(currentPrice)}
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    {/* Price change indicator */}
                    <div className={`flex items-center gap-1 px-3 py-1.5 rounded-lg ${isPositive ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'
                        }`}>
                        {isPositive ? (
                            <TrendingUp className="w-4 h-4" />
                        ) : (
                            <TrendingDown className="w-4 h-4" />
                        )}
                        <span className="font-semibold">
                            {isPositive ? '+' : ''}{priceChange.percent.toFixed(2)}%
                        </span>
                    </div>

                    {/* Period selector dropdown */}
                    <div className="relative">
                        <button
                            onClick={() => setShowDropdown(!showDropdown)}
                            className="flex items-center gap-2 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-white/80 text-sm transition-colors"
                        >
                            {PERIOD_LABELS[selectedPeriod]}
                            <ChevronDown className={`w-4 h-4 transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
                        </button>

                        {showDropdown && (
                            <div className="absolute right-0 mt-2 py-1 bg-slate-800 border border-white/10 rounded-lg shadow-xl z-10 min-w-[120px]">
                                {(Object.keys(PERIOD_LABELS) as ComparisonPeriod[]).map((period) => (
                                    <button
                                        key={period}
                                        onClick={() => {
                                            setSelectedPeriod(period);
                                            setShowDropdown(false);
                                        }}
                                        className={`w-full px-4 py-2 text-left text-sm hover:bg-white/10 transition-colors ${period === selectedPeriod ? 'text-purple-400' : 'text-white/80'
                                            }`}
                                    >
                                        {PERIOD_LABELS[period]}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Chart */}
            <div className="flex-1 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <defs>
                            <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={isPositive ? '#22c55e' : '#ef4444'} stopOpacity={0.3} />
                                <stop offset="100%" stopColor={isPositive ? '#22c55e' : '#ef4444'} stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <XAxis
                            dataKey="displayTime"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }}
                            interval="preserveStartEnd"
                        />
                        <YAxis
                            domain={yDomain}
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }}
                            tickFormatter={(value) => `¥${(value / 1000).toFixed(0)}k`}
                            width={50}
                        />
                        <Tooltip
                            contentStyle={{
                                backgroundColor: 'rgba(30, 41, 59, 0.95)',
                                border: '1px solid rgba(255,255,255,0.1)',
                                borderRadius: '8px',
                                boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
                            }}
                            labelStyle={{ color: 'rgba(255,255,255,0.6)' }}
                            itemStyle={{ color: 'white' }}
                            formatter={(value: number) => [formatCurrency(value), '価格']}
                        />
                        <ReferenceLine
                            y={priceChange.basePrice}
                            stroke="rgba(255,255,255,0.2)"
                            strokeDasharray="3 3"
                        />
                        <Line
                            type="linear"
                            dataKey="price"
                            stroke={isPositive ? '#22c55e' : '#ef4444'}
                            strokeWidth={2}
                            dot={false}
                            activeDot={{
                                r: 6,
                                stroke: isPositive ? '#22c55e' : '#ef4444',
                                strokeWidth: 2,
                                fill: '#1e293b',
                            }}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
