'use client';

import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useMarket } from '@/contexts/MarketContext';
import { formatCurrency, formatCoinAmount } from '@/lib/utils';
import { Wallet, TrendingUp, TrendingDown, PiggyBank, Coins } from 'lucide-react';
import { ADMIN_CREDENTIALS } from '@/types';

export function AssetPanel() {
    const { user } = useAuth();
    const { currentPrice } = useMarket();

    if (!user) return null;

    const isAdmin = user.name === ADMIN_CREDENTIALS.name;
    const coinValue = user.coins * currentPrice;

    // 管理者は総資産∞、一般ユーザーは通常計算
    const totalAssets = isAdmin ? Infinity : user.balance + coinValue;

    // 損益計算: principalAmount（元本）を基準に計算
    const principalAmount = user.principalAmount ?? user.initialBalance;
    const profit = isAdmin ? 0 : (user.balance + coinValue) - principalAmount;
    const profitPercent = isAdmin ? 0 : principalAmount > 0 ? (profit / principalAmount) * 100 : 0;
    const isProfit = profit >= 0;

    return (
        <div className="h-full flex flex-col gap-4">
            {/* Total Assets */}
            <div className="flex-1 p-4 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-2xl border border-purple-500/20">
                <div className="flex items-center gap-2 mb-2">
                    <PiggyBank className="w-4 h-4 text-purple-400" />
                    <span className="text-white/60 text-xs font-medium">総資産</span>
                </div>
                <div className="text-2xl font-bold text-white">
                    {isAdmin ? '∞' : formatCurrency(totalAssets)}
                </div>
            </div>

            {/* Balance and Coins */}
            <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-white/5 rounded-xl border border-white/5">
                    <div className="flex items-center gap-2 mb-1">
                        <Wallet className="w-3.5 h-3.5 text-cyan-400" />
                        <span className="text-white/50 text-xs">所持金</span>
                    </div>
                    <div className="text-lg font-semibold text-white">
                        {isAdmin ? '∞' : formatCurrency(user.balance)}
                    </div>
                </div>

                <div className="p-3 bg-white/5 rounded-xl border border-white/5">
                    <div className="flex items-center gap-2 mb-1">
                        <Coins className="w-3.5 h-3.5 text-amber-400" />
                        <span className="text-white/50 text-xs">保有コイン</span>
                    </div>
                    <div className="text-lg font-semibold text-white">
                        {formatCoinAmount(user.coins)} <span className="text-xs text-white/40">C</span>
                    </div>
                </div>
            </div>

            {/* Profit/Loss */}
            {!isAdmin && (
                <div className={`p-4 rounded-2xl border ${isProfit
                    ? 'bg-green-500/10 border-green-500/20'
                    : 'bg-red-500/10 border-red-500/20'
                    }`}>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            {isProfit ? (
                                <TrendingUp className="w-4 h-4 text-green-400" />
                            ) : (
                                <TrendingDown className="w-4 h-4 text-red-400" />
                            )}
                            <span className="text-white/60 text-xs font-medium">損益（元本比）</span>
                        </div>
                        <span className={`text-xs font-medium ${isProfit ? 'text-green-400' : 'text-red-400'}`}>
                            {isProfit ? '+' : ''}{profitPercent.toFixed(2)}%
                        </span>
                    </div>
                    <div className={`text-xl font-bold mt-1 ${isProfit ? 'text-green-400' : 'text-red-400'}`}>
                        {isProfit ? '+' : ''}{formatCurrency(profit)}
                    </div>
                </div>
            )}

            {/* Admin Badge */}
            {isAdmin && (
                <div className="p-3 bg-gradient-to-r from-amber-500/20 to-orange-500/20 rounded-xl border border-amber-500/30">
                    <div className="text-center text-amber-400 text-xs font-bold">
                        👑 管理者アカウント
                    </div>
                </div>
            )}
        </div>
    );
}
