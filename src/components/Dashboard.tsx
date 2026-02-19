'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useMarket } from '@/contexts/MarketContext';
import { useToast } from './Toast';
import { PriceChart } from './PriceChart';
import { PricePanel } from './PricePanel';
import { AssetPanel } from './AssetPanel';
import { TradePanel } from './TradePanel';
import { CountdownTimer } from './CountdownTimer';
import { AutoTradePanel } from './AutoTradePanel';
import { TransactionPanel } from './TransactionPanel';
import { RemittancePanel } from './RemittancePanel';
import { AdminPanel } from './AdminPanel';
import { LogOut, Sparkles, Clock, AlertTriangle } from 'lucide-react';

function HeaderClock() {
    const [time, setTime] = useState<string>('');

    useEffect(() => {
        const updateClock = () => {
            const now = new Date();
            const jstTime = now.toLocaleString('ja-JP', {
                timeZone: 'Asia/Tokyo',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false,
            });
            setTime(jstTime);
        };

        updateClock();
        const interval = setInterval(updateClock, 1000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-cyan-400 font-mono text-sm">{time}</span>
            <span className="text-white/40 text-xs">JST</span>
        </div>
    );
}

export function Dashboard() {
    const { user, logout, isAdmin } = useAuth();
    const { orderExecutionResults, clearExecutionResults, isPaused } = useMarket();
    const { showToast } = useToast();

    // Show toast notifications for order executions
    useEffect(() => {
        if (orderExecutionResults.length > 0) {
            orderExecutionResults.forEach((result) => {
                showToast(result.message, result.success ? 'success' : 'error');
            });
            clearExecutionResults();
        }
    }, [orderExecutionResults, showToast, clearExecutionResults]);

    if (!user) return null;

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/50 to-slate-900 p-4 md:p-6">
            {/* Background decorations */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10" />
                <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10" />
            </div>

            <div className="relative max-w-7xl mx-auto">
                {/* Market Paused Banner */}
                {isPaused && (
                    <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded-xl flex items-center justify-center gap-2">
                        <AlertTriangle className="w-5 h-5 text-red-400" />
                        <span className="text-red-400 font-medium text-sm">市場は現在停止中です</span>
                    </div>
                )}

                {/* Header */}
                <header className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-gradient-to-br from-amber-400 to-orange-500 rounded-xl shadow-lg">
                            <Sparkles className="w-6 h-6 text-white" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-white">Shiba-koku Coin</h1>
                            <p className="text-white/50 text-xs">仮想通貨取引シミュレーション</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        {/* Time Display */}
                        <HeaderClock />

                        <span className="text-white/60 text-sm hidden sm:block">
                            こんにちは、<span className="text-white font-medium">{user.name}</span> さん
                            {isAdmin && <span className="ml-1 text-amber-400">👑</span>}
                        </span>
                        <button
                            onClick={logout}
                            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white/70 hover:text-white text-sm transition-all"
                        >
                            <LogOut className="w-4 h-4" />
                            <span className="hidden sm:inline">ログアウト</span>
                        </button>
                    </div>
                </header>

                {/* Bento Grid Layout */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Chart Panel - Large (spans 2 columns, 2 rows) */}
                    <div className="col-span-1 md:col-span-2 lg:col-span-2 lg:row-span-2 backdrop-blur-xl bg-white/5 rounded-3xl border border-white/10 p-5 min-h-[300px] lg:min-h-[400px]">
                        <PriceChart />
                    </div>

                    {/* Price Panel */}
                    <div className="backdrop-blur-xl bg-white/5 rounded-3xl border border-white/10 p-5">
                        <PricePanel />
                    </div>

                    {/* Countdown Timer */}
                    <div className="backdrop-blur-xl bg-white/5 rounded-3xl border border-white/10 p-5">
                        <CountdownTimer />
                    </div>

                    {/* Asset Panel */}
                    <div className="col-span-1 backdrop-blur-xl bg-white/5 rounded-3xl border border-white/10 p-5">
                        <AssetPanel />
                    </div>

                    {/* Trade Panel */}
                    <div className="col-span-1 backdrop-blur-xl bg-white/5 rounded-3xl border border-white/10 p-5">
                        <TradePanel />
                    </div>

                    {/* Auto Trade Panel */}
                    <div className="col-span-1 md:col-span-2 lg:col-span-2 backdrop-blur-xl bg-white/5 rounded-3xl border border-white/10 p-5">
                        <AutoTradePanel />
                    </div>

                    {/* Transaction History Panel */}
                    <div className="col-span-1 md:col-span-2 lg:col-span-2 backdrop-blur-xl bg-white/5 rounded-3xl border border-white/10 p-5 min-h-[300px]">
                        <TransactionPanel />
                    </div>

                    {/* Remittance Panel */}
                    <div className="col-span-1 md:col-span-2 lg:col-span-2 backdrop-blur-xl bg-white/5 rounded-3xl border border-white/10 p-5">
                        <RemittancePanel />
                    </div>

                    {/* Admin Panel - Only visible to admins */}
                    {isAdmin && (
                        <div className="col-span-1 md:col-span-2 lg:col-span-4 backdrop-blur-xl bg-gradient-to-br from-amber-500/10 to-orange-500/10 rounded-3xl border border-amber-500/20 p-5">
                            <AdminPanel />
                        </div>
                    )}
                </div>

                {/* Footer */}
                <footer className="mt-6 text-center text-white/30 text-xs">
                    <p>⚠️ これはシミュレーションです。実際の取引ではありません。</p>
                </footer>
            </div>
        </div>
    );
}
