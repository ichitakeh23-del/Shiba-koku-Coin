'use client';

import React, { useState } from 'react';
import { useMarket } from '@/contexts/MarketContext';
import { formatCurrency, formatCoinAmount } from '@/lib/utils';
import { Bot, Plus, Trash2, TrendingUp, TrendingDown } from 'lucide-react';

export function AutoTradePanel() {
    const { currentPrice, orders, addOrder, cancelOrder } = useMarket();
    const [targetPrice, setTargetPrice] = useState<string>('');
    const [amount, setAmount] = useState<string>('');
    const [orderType, setOrderType] = useState<'buy' | 'sell'>('buy');
    const [error, setError] = useState<string>('');

    const handleAddOrder = () => {
        setError('');
        const price = parseFloat(targetPrice);
        const qty = parseFloat(amount);

        if (isNaN(price) || price <= 0) {
            setError('有効なトリガー価格を入力してください');
            return;
        }

        if (isNaN(qty) || qty <= 0) {
            setError('有効な数量を入力してください');
            return;
        }

        const result = addOrder({
            targetPrice: price,
            amount: qty,
            type: orderType,
        });

        if (result.success) {
            setTargetPrice('');
            setAmount('');
        } else {
            setError(result.error || '注文の登録に失敗しました');
        }
    };

    return (
        <div className="h-full flex flex-col">
            {/* Header */}
            <div className="flex items-center gap-2 mb-4">
                <Bot className="w-5 h-5 text-purple-400" />
                <h3 className="text-sm font-medium text-white/80">自動取引設定</h3>
            </div>

            {/* Order Form */}
            <div className="space-y-3 mb-4">
                {/* Order Type Toggle */}
                <div className="flex gap-2 p-1 bg-white/5 rounded-xl">
                    <button
                        onClick={() => setOrderType('buy')}
                        className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-all ${orderType === 'buy'
                            ? 'bg-green-500/30 text-green-400 shadow-lg'
                            : 'text-white/50 hover:text-white/70'
                            }`}
                    >
                        <TrendingDown className="w-3.5 h-3.5" />
                        買い
                    </button>
                    <button
                        onClick={() => setOrderType('sell')}
                        className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-all ${orderType === 'sell'
                            ? 'bg-red-500/30 text-red-400 shadow-lg'
                            : 'text-white/50 hover:text-white/70'
                            }`}
                    >
                        <TrendingUp className="w-3.5 h-3.5" />
                        売り
                    </button>
                </div>

                {/* Trigger Price */}
                <div>
                    <label className="block text-xs text-white/50 mb-1.5">
                        トリガー価格 (1C = ¥?)
                    </label>
                    <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40 text-sm">¥</span>
                        <input
                            type="number"
                            value={targetPrice}
                            onChange={(e) => setTargetPrice(e.target.value)}
                            placeholder={currentPrice.toString()}
                            className="w-full pl-7 pr-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all text-sm"
                        />
                    </div>
                    <p className="text-xs text-white/40 mt-1">
                        {orderType === 'buy' ? '価格が以下になったら購入' : '価格が以上になったら売却'}
                    </p>
                </div>

                {/* Amount */}
                <div>
                    <label className="block text-xs text-white/50 mb-1.5">数量 (C)</label>
                    <div className="relative">
                        <input
                            type="number"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="0.000001"
                            step="0.000001"
                            min="0"
                            className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all text-sm pr-8"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 text-xs">C</span>
                    </div>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="p-2 bg-red-500/20 border border-red-500/30 rounded-lg">
                        <p className="text-red-300 text-xs">{error}</p>
                    </div>
                )}

                {/* Add Order Button */}
                <button
                    onClick={handleAddOrder}
                    className="w-full flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-medium rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-200 text-sm"
                >
                    <Plus className="w-4 h-4" />
                    注文を登録
                </button>
            </div>

            {/* Active Orders List */}
            <div className="flex-1 min-h-0 overflow-hidden">
                <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-white/50">予約リスト</span>
                    <span className="text-xs text-white/40">{orders.length}件</span>
                </div>

                <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1">
                    {orders.length === 0 ? (
                        <div className="text-center py-4 text-white/30 text-xs">
                            予約注文はありません
                        </div>
                    ) : (
                        orders.map((order) => (
                            <div
                                key={order.id}
                                className={`p-3 rounded-xl border ${order.type === 'buy'
                                    ? 'bg-green-500/10 border-green-500/20'
                                    : 'bg-red-500/10 border-red-500/20'
                                    }`}
                            >
                                <div className="flex items-center justify-between mb-1">
                                    <span className={`text-xs font-medium ${order.type === 'buy' ? 'text-green-400' : 'text-red-400'
                                        }`}>
                                        {order.type === 'buy' ? '買い' : '売り'}
                                    </span>
                                    <button
                                        onClick={() => cancelOrder(order.id)}
                                        className="p-1 hover:bg-white/10 rounded-lg transition-colors text-white/40 hover:text-red-400"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                                <div className="flex items-baseline gap-2">
                                    <span className="text-white font-medium text-sm">
                                        {formatCurrency(order.targetPrice)}
                                    </span>
                                    <span className="text-white/50 text-xs">
                                        × {formatCoinAmount(order.amount)}C
                                    </span>
                                </div>
                                <div className="text-xs text-white/40 mt-1">
                                    {order.type === 'buy' ? '↓' : '↑'} {order.type === 'buy' ? '以下で購入' : '以上で売却'}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
