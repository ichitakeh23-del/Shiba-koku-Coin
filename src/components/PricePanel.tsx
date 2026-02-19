'use client';

import React from 'react';
import { useMarket } from '@/contexts/MarketContext';
import { formatCurrency } from '@/lib/utils';
import { Coins } from 'lucide-react';

export function PricePanel() {
    const { currentPrice } = useMarket();

    return (
        <div className="h-full flex flex-col justify-center">
            <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-gradient-to-br from-amber-400 to-orange-500 rounded-xl">
                    <Coins className="w-5 h-5 text-white" />
                </div>
                <span className="text-white/60 text-sm font-medium">現在の価格</span>
            </div>
            <div className="text-4xl font-bold text-white tracking-tight">
                {formatCurrency(currentPrice)}
            </div>
            <div className="text-white/40 text-sm mt-1">
                / 1 Shiba-koku Coin
            </div>
        </div>
    );
}
