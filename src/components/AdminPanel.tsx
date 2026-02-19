'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useMarket } from '@/contexts/MarketContext';
import { formatCurrency, formatNumber } from '@/lib/utils';
import {
    Settings,
    Users,
    Pause,
    Play,
    RotateCcw,
    Send,
    MinusCircle,
    ChevronDown,
    ChevronUp,
    Shield
} from 'lucide-react';
import { useToast } from './Toast';
import type { VolatilityTier, User } from '@/types';
import { DEFAULT_VOLATILITY_TABLE } from '@/types';

export function AdminPanel() {
    const { user, getAllUsers, updateUserByName } = useAuth();
    const {
        isPaused,
        updateInterval,
        currentPrice,
        updateMarketSettings,
        resetMarketSettings,
        getVolatilityTable
    } = useMarket();
    const { showToast } = useToast();

    const [activeTab, setActiveTab] = useState<'market' | 'users'>('market');
    const [showVolatilityEditor, setShowVolatilityEditor] = useState(false);
    const [editingTable, setEditingTable] = useState<VolatilityTier[]>([]);
    const [newInterval, setNewInterval] = useState(10);

    // ユーザー管理用
    const [usersList, setUsersList] = useState<User[]>([]);
    const [selectedUser, setSelectedUser] = useState<string | null>(null);
    const [actionType, setActionType] = useState<'send' | 'confiscate_jpy' | 'confiscate_coin' | null>(null);
    const [actionAmount, setActionAmount] = useState('');

    // 初期化
    useEffect(() => {
        setEditingTable(getVolatilityTable());
        setNewInterval(updateInterval / 1000);
    }, [getVolatilityTable, updateInterval]);

    // ユーザーリストの更新
    useEffect(() => {
        if (activeTab === 'users' && user?.isAdmin) {
            const fetchUsers = async () => {
                const users = await getAllUsers();
                setUsersList(users.filter(u => u.name !== user.name));
            };
            fetchUsers();
        }
    }, [activeTab, user, getAllUsers]);

    if (!user?.isAdmin) return null;

    const handleTogglePause = () => {
        updateMarketSettings({ isMarketPaused: !isPaused });
        showToast(isPaused ? '市場を再開しました' : '市場を停止しました', 'success');
    };

    const handleUpdateInterval = () => {
        const intervalMs = Math.max(1000, newInterval * 1000);
        updateMarketSettings({ updateInterval: intervalMs });
        showToast(`更新間隔を${newInterval}秒に変更しました`, 'success');
    };

    const handleSaveVolatilityTable = () => {
        updateMarketSettings({ volatilityTable: editingTable });
        showToast('ボラティリティテーブルを更新しました', 'success');
        setShowVolatilityEditor(false);
    };

    const handleResetAll = () => {
        resetMarketSettings();
        setEditingTable(DEFAULT_VOLATILITY_TABLE);
        setNewInterval(10);
        showToast('設定をデフォルトにリセットしました', 'info');
    };

    const handleUserAction = async () => {
        if (!selectedUser || !actionType || !actionAmount) return;

        const amount = parseFloat(actionAmount);
        if (isNaN(amount) || amount <= 0) {
            showToast('有効な金額を入力してください', 'error');
            return;
        }

        const targetUser = usersList.find(u => u.name === selectedUser);
        if (!targetUser) return;

        switch (actionType) {
            case 'send':
                await updateUserByName(selectedUser, {
                    balance: targetUser.balance + amount,
                    principalAmount: (targetUser.principalAmount || targetUser.initialBalance) + amount
                });
                showToast(`${selectedUser} に ¥${amount.toLocaleString()} を送金しました`, 'success');
                break;
            case 'confiscate_jpy':
                const newBalance = Math.max(0, targetUser.balance - amount);
                await updateUserByName(selectedUser, { balance: newBalance });
                showToast(`${selectedUser} から ¥${amount.toLocaleString()} を没収しました`, 'success');
                break;
            case 'confiscate_coin':
                const newCoins = Math.max(0, targetUser.coins - amount);
                await updateUserByName(selectedUser, { coins: newCoins });
                showToast(`${selectedUser} から ${amount}C を没収しました`, 'success');
                break;
        }

        setSelectedUser(null);
        setActionType(null);
        setActionAmount('');

        // リストを再取得
        const updatedUsers = await getAllUsers();
        setUsersList(updatedUsers.filter(u => u.name !== user!.name));
    };

    return (
        <div className="h-full flex flex-col">
            {/* Header */}
            <div className="flex items-center gap-2 mb-4">
                <Shield className="w-5 h-5 text-amber-400" />
                <h3 className="text-sm font-medium text-white/80">管理者パネル</h3>
                <span className="ml-auto text-xs text-white/40">
                    設定は全ユーザーに即時反映されます
                </span>
            </div>

            {/* Tab Toggle */}
            <div className="flex gap-2 p-1 bg-white/5 rounded-xl mb-4">
                <button
                    onClick={() => setActiveTab('market')}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-all ${activeTab === 'market'
                        ? 'bg-amber-500/30 text-amber-400 shadow-lg'
                        : 'text-white/50 hover:text-white/70'
                        }`}
                >
                    <Settings className="w-3.5 h-3.5" />
                    市場操作
                </button>
                <button
                    onClick={() => setActiveTab('users')}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-all ${activeTab === 'users'
                        ? 'bg-amber-500/30 text-amber-400 shadow-lg'
                        : 'text-white/50 hover:text-white/70'
                        }`}
                >
                    <Users className="w-3.5 h-3.5" />
                    ユーザー管理
                </button>
            </div>

            {/* Market Control Tab */}
            {activeTab === 'market' && (
                <div className="space-y-4 flex-1 overflow-y-auto">
                    {/* Market Status */}
                    <div className="p-3 bg-white/5 rounded-xl flex items-center justify-between">
                        <div>
                            <span className="text-xs text-white/50">市場ステータス</span>
                            <p className={`text-sm font-bold ${isPaused ? 'text-red-400' : 'text-green-400'}`}>
                                {isPaused ? '停止中' : '稼働中'}
                            </p>
                        </div>
                        <button
                            onClick={handleTogglePause}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-all ${isPaused
                                ? 'bg-green-500/30 text-green-400 hover:bg-green-500/40'
                                : 'bg-red-500/30 text-red-400 hover:bg-red-500/40'
                                }`}
                        >
                            {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                            {isPaused ? '再開' : '停止'}
                        </button>
                    </div>

                    {/* Update Interval */}
                    <div className="p-3 bg-white/5 rounded-xl">
                        <label className="block text-xs text-white/50 mb-2">更新間隔（秒）</label>
                        <div className="flex gap-2">
                            <input
                                type="number"
                                value={newInterval}
                                onChange={(e) => setNewInterval(Number(e.target.value))}
                                min={1}
                                max={60}
                                className="flex-1 px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                            />
                            <button
                                onClick={handleUpdateInterval}
                                className="px-4 py-2 bg-amber-500/30 text-amber-400 rounded-lg text-xs font-medium hover:bg-amber-500/40 transition-colors"
                            >
                                適用
                            </button>
                        </div>
                    </div>

                    {/* Volatility Editor Toggle */}
                    <div className="p-3 bg-white/5 rounded-xl">
                        <button
                            onClick={() => setShowVolatilityEditor(!showVolatilityEditor)}
                            className="w-full flex items-center justify-between text-white/80 text-sm font-medium"
                        >
                            <span>ボラティリティテーブル編集</span>
                            {showVolatilityEditor ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>

                        {showVolatilityEditor && (
                            <div className="mt-3 space-y-2">
                                <div className="grid grid-cols-3 gap-2 text-xs text-white/50 mb-1">
                                    <span>確率</span>
                                    <span>最小変動率</span>
                                    <span>最大変動率</span>
                                </div>
                                {editingTable.map((tier, index) => (
                                    <div key={index} className="grid grid-cols-3 gap-2">
                                        <input
                                            type="number"
                                            value={tier.chance}
                                            onChange={(e) => {
                                                const newTable = [...editingTable];
                                                newTable[index] = { ...tier, chance: Number(e.target.value) };
                                                setEditingTable(newTable);
                                            }}
                                            step={0.001}
                                            min={0}
                                            max={1}
                                            className="px-2 py-1 bg-white/5 border border-white/10 rounded text-white text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
                                        />
                                        <input
                                            type="number"
                                            value={tier.min}
                                            onChange={(e) => {
                                                const newTable = [...editingTable];
                                                newTable[index] = { ...tier, min: Number(e.target.value) };
                                                setEditingTable(newTable);
                                            }}
                                            step={0.01}
                                            className="px-2 py-1 bg-white/5 border border-white/10 rounded text-white text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
                                        />
                                        <input
                                            type="number"
                                            value={tier.max}
                                            onChange={(e) => {
                                                const newTable = [...editingTable];
                                                newTable[index] = { ...tier, max: Number(e.target.value) };
                                                setEditingTable(newTable);
                                            }}
                                            step={0.01}
                                            className="px-2 py-1 bg-white/5 border border-white/10 rounded text-white text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
                                        />
                                    </div>
                                ))}
                                <button
                                    onClick={handleSaveVolatilityTable}
                                    className="w-full mt-2 py-2 bg-amber-500/30 text-amber-400 rounded-lg text-xs font-medium hover:bg-amber-500/40 transition-colors"
                                >
                                    テーブルを保存
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Reset Button */}
                    <button
                        onClick={handleResetAll}
                        className="w-full flex items-center justify-center gap-2 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 rounded-xl text-xs font-medium transition-colors"
                    >
                        <RotateCcw className="w-4 h-4" />
                        デフォルトにリセット
                    </button>
                </div>
            )}

            {/* Users Management Tab */}
            {activeTab === 'users' && (
                <div className="space-y-3 flex-1 overflow-y-auto">
                    {usersList.length === 0 ? (
                        <div className="text-center py-8 text-white/30 text-xs">
                            登録ユーザーがいません
                        </div>
                    ) : (
                        <>
                            {/* User List */}
                            <div className="space-y-2 max-h-[200px] overflow-y-auto">
                                {usersList.map((u) => {
                                    const coinValue = u.coins * currentPrice;
                                    const totalAssets = u.balance + coinValue;
                                    const principalAmount = u.principalAmount ?? u.initialBalance;
                                    const profit = totalAssets - principalAmount;

                                    return (
                                        <div
                                            key={u.id}
                                            onClick={() => setSelectedUser(selectedUser === u.name ? null : u.name)}
                                            className={`p-3 rounded-xl border cursor-pointer transition-all ${selectedUser === u.name
                                                ? 'bg-amber-500/20 border-amber-500/30'
                                                : 'bg-white/5 border-white/10 hover:bg-white/10'
                                                }`}
                                        >
                                            <div className="flex items-center justify-between mb-1">
                                                <span className="text-white font-medium text-sm">{u.name}</span>
                                                <span className={`text-xs font-medium ${profit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                                    {profit >= 0 ? '+' : ''}{formatCurrency(profit)}
                                                </span>
                                            </div>
                                            <div className="grid grid-cols-3 gap-2 text-xs">
                                                <div>
                                                    <span className="text-white/40">総資産</span>
                                                    <p className="text-white/80">{formatCurrency(totalAssets)}</p>
                                                </div>
                                                <div>
                                                    <span className="text-white/40">所持金</span>
                                                    <p className="text-white/80">{formatCurrency(u.balance)}</p>
                                                </div>
                                                <div>
                                                    <span className="text-white/40">コイン</span>
                                                    <p className="text-white/80">{formatNumber(u.coins, 2)}C</p>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Action Panel */}
                            {selectedUser && (
                                <div className="p-3 bg-white/5 rounded-xl border border-amber-500/30 space-y-3">
                                    <p className="text-xs text-white/60">
                                        対象: <span className="text-amber-400 font-medium">{selectedUser}</span>
                                    </p>

                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => setActionType('send')}
                                            className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${actionType === 'send'
                                                ? 'bg-green-500/30 text-green-400'
                                                : 'bg-white/5 text-white/50 hover:text-white/70'
                                                }`}
                                        >
                                            <Send className="w-3 h-3 inline mr-1" />
                                            送金
                                        </button>
                                        <button
                                            onClick={() => setActionType('confiscate_jpy')}
                                            className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${actionType === 'confiscate_jpy'
                                                ? 'bg-red-500/30 text-red-400'
                                                : 'bg-white/5 text-white/50 hover:text-white/70'
                                                }`}
                                        >
                                            <MinusCircle className="w-3 h-3 inline mr-1" />
                                            JPY没収
                                        </button>
                                        <button
                                            onClick={() => setActionType('confiscate_coin')}
                                            className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${actionType === 'confiscate_coin'
                                                ? 'bg-orange-500/30 text-orange-400'
                                                : 'bg-white/5 text-white/50 hover:text-white/70'
                                                }`}
                                        >
                                            <MinusCircle className="w-3 h-3 inline mr-1" />
                                            C没収
                                        </button>
                                    </div>

                                    {actionType && (
                                        <div className="flex gap-2">
                                            <input
                                                type="number"
                                                value={actionAmount}
                                                onChange={(e) => setActionAmount(e.target.value)}
                                                placeholder={actionType === 'confiscate_coin' ? '数量 (C)' : '金額 (JPY)'}
                                                className="flex-1 px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-amber-500"
                                            />
                                            <button
                                                onClick={handleUserAction}
                                                className="px-4 py-2 bg-amber-500/30 text-amber-400 rounded-lg text-xs font-medium hover:bg-amber-500/40 transition-colors"
                                            >
                                                実行
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
