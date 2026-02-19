'use client';

import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useMarket } from '@/contexts/MarketContext';
import { formatCurrency, formatCoinAmount } from '@/lib/utils';
import { ShoppingCart, Banknote, AlertCircle, CheckCircle } from 'lucide-react';

export function TradePanel() {
    const { user } = useAuth();
    const { currentPrice, buy, sell } = useMarket();
    const [amount, setAmount] = useState<string>('');
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    if (!user) return null;

    const numAmount = parseFloat(amount) || 0;
    const totalCost = numAmount * currentPrice;
    const maxBuyable = Math.floor((user.balance / currentPrice) * 1000000) / 1000000;

    const handleBuy = () => {
        const result = buy(numAmount);
        if (result.success) {
            setMessage({ type: 'success', text: `${formatCoinAmount(numAmount)}Cを購入しました` });
            setAmount('');
        } else {
            setMessage({ type: 'error', text: result.error || '購入に失敗しました' });
        }
        setTimeout(() => setMessage(null), 3000);
    };

    const handleSell = () => {
        const result = sell(numAmount);
        if (result.success) {
            setMessage({ type: 'success', text: `${formatCoinAmount(numAmount)}Cを売却しました` });
            setAmount('');
        } else {
            setMessage({ type: 'error', text: result.error || '売却に失敗しました' });
        }
        setTimeout(() => setMessage(null), 3000);
    };

    const setMaxBuy = () => setAmount(maxBuyable.toString());
    const setMaxSell = () => setAmount(user.coins.toString());

    return (
        <div className="h-full flex flex-col">
            <h3 className="text-sm font-medium text-white/60 mb-4">取引</h3>

            {/* Amount input */}
            <div className="mb-4">
                <label className="block text-xs text-white/50 mb-2">数量 (C)</label>
                <div className="relative">
                    <input
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0.000001"
                        step="0.000001"
                        min="0"
                        className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all text-lg font-medium"
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 text-sm">
                        C
                    </div>
                </div>
            </div>

            {/* Quick amount buttons */}
            <div className="flex gap-2 mb-4">
                <button
                    onClick={setMaxBuy}
                    className="flex-1 py-2 text-xs font-medium text-cyan-400 bg-cyan-400/10 hover:bg-cyan-400/20 rounded-lg transition-colors"
                >
                    最大購入可能
                </button>
                <button
                    onClick={setMaxSell}
                    className="flex-1 py-2 text-xs font-medium text-amber-400 bg-amber-400/10 hover:bg-amber-400/20 rounded-lg transition-colors"
                >
                    全額売却
                </button>
            </div>

            {/* Total display */}
            <div className="p-3 bg-white/5 rounded-xl mb-4">
                <div className="flex justify-between items-center">
                    <span className="text-white/50 text-sm">取引総額</span>
                    <span className="text-white font-semibold">{formatCurrency(totalCost)}</span>
                </div>
            </div>

            {/* Message */}
            {message && (
                <div className={`flex items-center gap-2 p-3 rounded-xl mb-4 ${message.type === 'success'
                    ? 'bg-green-500/20 text-green-400'
                    : 'bg-red-500/20 text-red-400'
                    }`}>
                    {message.type === 'success' ? (
                        <CheckCircle className="w-4 h-4 flex-shrink-0" />
                    ) : (
                        <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    )}
                    <span className="text-sm">{message.text}</span>
                </div>
            )}

            {/* Action buttons */}
            <div className="grid grid-cols-2 gap-3 mt-auto">
                <button
                    onClick={handleBuy}
                    disabled={numAmount <= 0 || totalCost > user.balance}
                    className="flex items-center justify-center gap-2 py-3.5 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 disabled:from-gray-600 disabled:to-gray-600 disabled:opacity-50 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:transform-none transition-all duration-200"
                >
                    <ShoppingCart className="w-4 h-4" />
                    買う
                </button>
                <button
                    onClick={handleSell}
                    disabled={numAmount <= 0 || numAmount > user.coins}
                    className="flex items-center justify-center gap-2 py-3.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 disabled:from-gray-600 disabled:to-gray-600 disabled:opacity-50 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:transform-none transition-all duration-200"
                >
                    <Banknote className="w-4 h-4" />
                    売る
                </button>
            </div>
        </div>
    );
}
