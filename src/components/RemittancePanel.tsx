'use client';

import React, { useState, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useMarket } from '@/contexts/MarketContext';
import { useToast } from './Toast';
import { Send, Download, Eye, EyeOff, ArrowRight } from 'lucide-react';
import type { PendingTransfer } from '@/types';
import { ADMIN_CREDENTIALS } from '@/types';

const PENDING_TRANSFERS_KEY = 'pendingTransfers';

function getPendingTransfers(): PendingTransfer[] {
    const stored = localStorage.getItem(PENDING_TRANSFERS_KEY);
    return stored ? JSON.parse(stored) : [];
}

function savePendingTransfers(transfers: PendingTransfer[]): void {
    localStorage.setItem(PENDING_TRANSFERS_KEY, JSON.stringify(transfers));
}

export function RemittancePanel() {
    const { user, findUserByName, updateUser, updateUserByName } = useAuth();
    const { addTransaction } = useMarket();
    const { showToast } = useToast();

    const [activeTab, setActiveTab] = useState<'send' | 'receive'>('send');

    // Send form state
    const [receiverName, setReceiverName] = useState('');
    const [sendAmount, setSendAmount] = useState('');
    const [sendPasscode, setSendPasscode] = useState('');
    const [showSendPasscode, setShowSendPasscode] = useState(false);

    // Receive form state
    const [senderName, setSenderName] = useState('');
    const [receivePasscode, setReceivePasscode] = useState('');
    const [showReceivePasscode, setShowReceivePasscode] = useState(false);

    const [error, setError] = useState('');

    const isAdmin = user?.name === ADMIN_CREDENTIALS.name;

    const handleSend = useCallback(async () => {
        setError('');

        if (!user) {
            setError('ログインしてください');
            return;
        }

        const amount = parseFloat(sendAmount);

        // Validation
        if (!receiverName.trim()) {
            setError('送金先のユーザー名を入力してください');
            return;
        }

        if (receiverName.trim() === user.name) {
            setError('自分自身には送金できません');
            return;
        }

        if (isNaN(amount) || amount <= 0) {
            setError('有効な金額を入力してください');
            return;
        }

        if (!sendPasscode.trim() || sendPasscode.length > 12) {
            setError('パスコードは1〜12文字で入力してください');
            return;
        }

        // 管理者は残高チェック免除
        if (!isAdmin && amount > user.balance) {
            setError('所持金が不足しています');
            return;
        }

        // Check if receiver exists
        const receiver = await findUserByName(receiverName.trim());
        if (!receiver) {
            setError('送金先のユーザーが見つかりません');
            return;
        }

        // Deduct from sender immediately (管理者は減らさない)
        if (!isAdmin) {
            await updateUser({
                balance: user.balance - amount,
                principalAmount: (user.principalAmount || user.initialBalance) - amount
            });
        }

        // Create pending transfer
        const newTransfer: PendingTransfer = {
            id: crypto.randomUUID(),
            senderName: user.name,
            receiverName: receiverName.trim(),
            amount,
            passcode: sendPasscode.trim(),
            createdAt: Date.now(),
        };

        const transfers = getPendingTransfers();
        transfers.push(newTransfer);
        savePendingTransfers(transfers);

        // 取引履歴に記録
        addTransaction('transfer_out', amount, 0, receiverName.trim());

        // Clear form
        setReceiverName('');
        setSendAmount('');
        setSendPasscode('');

        showToast('送金手続き（送金側）完了しました！', 'success');
    }, [user, receiverName, sendAmount, sendPasscode, isAdmin, findUserByName, updateUser, addTransaction, showToast]);

    const handleReceive = useCallback(async () => {
        setError('');

        if (!user) {
            setError('ログインしてください');
            return;
        }

        // Validation
        if (!senderName.trim()) {
            setError('送信元のユーザー名を入力してください');
            return;
        }

        if (!receivePasscode.trim()) {
            setError('パスコードを入力してください');
            return;
        }

        // Find matching pending transfer
        const transfers = getPendingTransfers();
        const transferIndex = transfers.findIndex(
            (t) =>
                t.senderName === senderName.trim() &&
                t.receiverName === user.name &&
                t.passcode === receivePasscode.trim()
        );

        if (transferIndex === -1) {
            setError('一致する送金データが見つかりません');
            return;
        }

        const transfer = transfers[transferIndex];

        // Add to receiver's balance and principalAmount
        await updateUser({
            balance: user.balance + transfer.amount,
            principalAmount: (user.principalAmount || user.initialBalance) + transfer.amount
        });

        // Remove the pending transfer (prevent double receive)
        transfers.splice(transferIndex, 1);
        savePendingTransfers(transfers);

        // 取引履歴に記録
        addTransaction('transfer_in', transfer.amount, 0, transfer.senderName);

        // Clear form
        setSenderName('');
        setReceivePasscode('');

        showToast(`入金が完了しました！（¥${transfer.amount.toLocaleString()}）`, 'success');
    }, [user, senderName, receivePasscode, updateUser, addTransaction, showToast]);

    if (!user) return null;

    const displayBalance = isAdmin ? '∞' : `¥${user.balance.toLocaleString()}`;

    return (
        <div className="h-full flex flex-col">
            {/* Header */}
            <div className="flex items-center gap-2 mb-4">
                <Send className="w-5 h-5 text-cyan-400" />
                <h3 className="text-sm font-medium text-white/80">送金・受取</h3>
            </div>

            {/* Tab Toggle */}
            <div className="flex gap-2 p-1 bg-white/5 rounded-xl mb-4">
                <button
                    onClick={() => { setActiveTab('send'); setError(''); }}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-medium transition-all ${activeTab === 'send'
                        ? 'bg-cyan-500/30 text-cyan-400 shadow-lg'
                        : 'text-white/50 hover:text-white/70'
                        }`}
                >
                    <Send className="w-3.5 h-3.5" />
                    送金する
                </button>
                <button
                    onClick={() => { setActiveTab('receive'); setError(''); }}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-medium transition-all ${activeTab === 'receive'
                        ? 'bg-emerald-500/30 text-emerald-400 shadow-lg'
                        : 'text-white/50 hover:text-white/70'
                        }`}
                >
                    <Download className="w-3.5 h-3.5" />
                    受け取る
                </button>
            </div>

            {/* Send Form */}
            {activeTab === 'send' && (
                <div className="space-y-3 flex-1">
                    {/* Current Balance */}
                    <div className="p-3 bg-white/5 rounded-xl">
                        <span className="text-xs text-white/50">送金可能残高</span>
                        <p className="text-lg font-bold text-white">
                            {displayBalance}
                        </p>
                    </div>

                    {/* Receiver Name */}
                    <div>
                        <label className="block text-xs text-white/50 mb-1.5">
                            送金先ユーザー名
                        </label>
                        <input
                            type="text"
                            value={receiverName}
                            onChange={(e) => setReceiverName(e.target.value)}
                            placeholder="ユーザー名を入力"
                            className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all text-sm"
                        />
                    </div>

                    {/* Amount */}
                    <div>
                        <label className="block text-xs text-white/50 mb-1.5">
                            送金金額 (JPY)
                        </label>
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40 text-sm">¥</span>
                            <input
                                type="number"
                                value={sendAmount}
                                onChange={(e) => setSendAmount(e.target.value)}
                                placeholder="0"
                                min="1"
                                className="w-full pl-7 pr-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all text-sm"
                            />
                        </div>
                    </div>

                    {/* Passcode */}
                    <div>
                        <label className="block text-xs text-white/50 mb-1.5">
                            送受信パスコード (12桁以内)
                        </label>
                        <div className="relative">
                            <input
                                type={showSendPasscode ? 'text' : 'password'}
                                value={sendPasscode}
                                onChange={(e) => setSendPasscode(e.target.value)}
                                placeholder="パスコードを設定"
                                maxLength={12}
                                className="w-full px-3 py-2.5 pr-10 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all text-sm"
                            />
                            <button
                                type="button"
                                onClick={() => setShowSendPasscode((v) => !v)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/60 transition-colors"
                            >
                                {showSendPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                        </div>
                    </div>

                    {/* Error */}
                    {error && (
                        <div className="p-2 bg-red-500/20 border border-red-500/30 rounded-lg">
                            <p className="text-red-300 text-xs">{error}</p>
                        </div>
                    )}

                    {/* Submit Button */}
                    <button
                        onClick={handleSend}
                        className="w-full flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-medium rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-200 text-sm"
                    >
                        <Send className="w-4 h-4" />
                        送金を実行
                        <ArrowRight className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* Receive Form */}
            {activeTab === 'receive' && (
                <div className="space-y-3 flex-1">
                    {/* Current Balance */}
                    <div className="p-3 bg-white/5 rounded-xl">
                        <span className="text-xs text-white/50">現在の残高</span>
                        <p className="text-lg font-bold text-white">
                            {displayBalance}
                        </p>
                    </div>

                    {/* Sender Name */}
                    <div>
                        <label className="block text-xs text-white/50 mb-1.5">
                            送信元ユーザー名
                        </label>
                        <input
                            type="text"
                            value={senderName}
                            onChange={(e) => setSenderName(e.target.value)}
                            placeholder="ユーザー名を入力"
                            className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all text-sm"
                        />
                    </div>

                    {/* Passcode */}
                    <div>
                        <label className="block text-xs text-white/50 mb-1.5">
                            送受信パスコード
                        </label>
                        <div className="relative">
                            <input
                                type={showReceivePasscode ? 'text' : 'password'}
                                value={receivePasscode}
                                onChange={(e) => setReceivePasscode(e.target.value)}
                                placeholder="パスコードを入力"
                                maxLength={12}
                                className="w-full px-3 py-2.5 pr-10 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all text-sm"
                            />
                            <button
                                type="button"
                                onClick={() => setShowReceivePasscode((v) => !v)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/60 transition-colors"
                            >
                                {showReceivePasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                        </div>
                    </div>

                    {/* Error */}
                    {error && (
                        <div className="p-2 bg-red-500/20 border border-red-500/30 rounded-lg">
                            <p className="text-red-300 text-xs">{error}</p>
                        </div>
                    )}

                    {/* Submit Button */}
                    <button
                        onClick={handleReceive}
                        className="w-full flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-medium rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-200 text-sm"
                    >
                        <Download className="w-4 h-4" />
                        入金を受け取る
                    </button>
                </div>
            )}
        </div>
    );
}
