'use client';

import React from 'react';
import { useMarket } from '@/contexts/MarketContext';
import { formatCurrency, formatCoinAmount } from '@/lib/utils';
import { History, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownLeft } from 'lucide-react';

export function TransactionPanel() {
    const { transactions } = useMarket();

    const getTypeInfo = (type: string) => {
        switch (type) {
            case 'buy':
                return { label: 'BUY', icon: TrendingDown, color: 'text-green-400' };
            case 'sell':
                return { label: 'SELL', icon: TrendingUp, color: 'text-red-400' };
            case 'transfer_in':
                return { label: 'IN', icon: ArrowDownLeft, color: 'text-cyan-400' };
            case 'transfer_out':
                return { label: 'OUT', icon: ArrowUpRight, color: 'text-orange-400' };
            default:
                return { label: type.toUpperCase(), icon: History, color: 'text-white/60' };
        }
    };

    return (
        <div className="h-full flex flex-col">
            {/* Header */}
            <div className="flex items-center gap-2 mb-4">
                <History className="w-5 h-5 text-purple-400" />
                <h3 className="text-sm font-medium text-white/80">取引履歴</h3>
            </div>

            {/* Transactions List */}
            <div className="flex-1 min-h-0 overflow-hidden">
                {transactions.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-white/30 text-xs gap-2">
                        <History className="w-8 h-8 opacity-20" />
                        <p>取引履歴はありません</p>
                    </div>
                ) : (
                    <div className="h-full overflow-y-auto pr-2 space-y-2">
                        <table className="w-full text-xs text-left">
                            <thead className="sticky top-0 bg-[#0f172a] text-white/40 font-medium">
                                <tr>
                                    <th className="pb-2 pl-2">タイプ</th>
                                    <th className="pb-2">日時</th>
                                    <th className="pb-2 text-right">詳細</th>
                                    <th className="pb-2 text-right pr-2">合計額</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {transactions.map((tx) => {
                                    const typeInfo = getTypeInfo(tx.type);
                                    const IconComponent = typeInfo.icon;
                                    const isTransfer = tx.type === 'transfer_in' || tx.type === 'transfer_out';

                                    return (
                                        <tr key={tx.id} className="hover:bg-white/5 transition-colors">
                                            <td className="py-2.5 pl-2">
                                                <div className={`inline-flex items-center gap-1 font-bold ${typeInfo.color}`}>
                                                    <IconComponent className="w-3 h-3" />
                                                    {typeInfo.label}
                                                </div>
                                            </td>
                                            <td className="py-2.5 text-white/60">
                                                {new Date(tx.timestamp).toLocaleString('ja-JP', {
                                                    month: '2-digit',
                                                    day: '2-digit',
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                    second: '2-digit',
                                                })}
                                            </td>
                                            <td className="py-2.5 text-right">
                                                {isTransfer ? (
                                                    <div className="text-white/60">
                                                        {tx.type === 'transfer_in' ? 'From: ' : 'To: '}
                                                        <span className="text-white/80">{tx.counterpartyName || '-'}</span>
                                                    </div>
                                                ) : (
                                                    <>
                                                        <div className="text-white/80">{formatCurrency(tx.price)}</div>
                                                        <div className="text-white/40">{formatCoinAmount(tx.amount)}C</div>
                                                    </>
                                                )}
                                            </td>
                                            <td className="py-2.5 text-right pr-2 font-medium text-white">
                                                {isTransfer ? (
                                                    <span className={tx.type === 'transfer_in' ? 'text-cyan-400' : 'text-orange-400'}>
                                                        {tx.type === 'transfer_in' ? '+' : '-'}{formatCurrency(tx.total)}
                                                    </span>
                                                ) : (
                                                    formatCurrency(tx.total)
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
