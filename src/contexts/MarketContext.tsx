'use client';

import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { supabase } from '@/lib/supabase';
import type { MarketSettings, MarketData, Transaction, Order, GlobalState, PriceHistoryPoint, VolatilityTier } from '@/types';
import {
    DEFAULT_GLOBAL_STATE,
    MAX_HISTORY_POINTS
} from '@/types';

// Supabaseテーブル定義に合わせた型
interface MarketStateRow {
    id: number;
    current_price: number;
    is_paused: boolean;
    update_interval: number;
    volatility_table: VolatilityTier[];
    last_updated_at: string;
}

interface TransactionRow {
    id: string;
    user_id: string | null;
    type: string;
    amount: number;
    price: number | null;
    total: number;
    counterparty_name: string | null;
    created_at: string;
}

interface MarketContextType extends MarketData {
    buy: (amount: number) => { success: boolean; error?: string };
    sell: (amount: number) => { success: boolean; error?: string };
    orders: Order[];
    addOrder: (order: Omit<Order, 'id' | 'createdAt'>) => { success: boolean; error?: string };
    cancelOrder: (orderId: string) => void;
    countdown: number;
    orderExecutionResults: { success: boolean; message: string }[];
    clearExecutionResults: () => void;
    // 管理者用
    updateMarketSettings: (settings: Partial<MarketSettings>) => Promise<void>;
    resetMarketSettings: () => Promise<void>;
    getVolatilityTable: () => VolatilityTier[];
    // その他の関数
    addTransaction: (type: 'transfer_in' | 'transfer_out', amount: number, price: number, counterparty?: string) => Promise<void>;
}

const MarketContext = createContext<MarketContextType | undefined>(undefined);

export function MarketProvider({ children }: { children: React.ReactNode }) {
    const { user, updateUser, isAdmin } = useAuth();

    // State definitions
    const [currentPrice, setCurrentPrice] = useState(10000);
    const [lastPrice, setLastPrice] = useState(10000); // 前回の価格（変動計算用）
    const [priceHistory, setPriceHistory] = useState<PriceHistoryPoint[]>([]);
    const [trend, setTrend] = useState<'up' | 'down' | 'stable'>('stable');
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [orders, setOrders] = useState<Order[]>([]);
    const [orderExecutionResults, setOrderExecutionResults] = useState<{ success: boolean; message: string }[]>([]);

    // Global settings from DB
    const [isPaused, setIsPaused] = useState(false);
    const [updateInterval, setUpdateInterval] = useState(10000);
    const [volatilityTable, setVolatilityTable] = useState<VolatilityTier[]>(DEFAULT_GLOBAL_STATE.volatilityTable);

    // Countdown
    const [countdown, setCountdown] = useState(10); // 表示用（秒）
    const nextUpdateRef = useRef<number>(Date.now() + 10000);

    // Refs for accessing current state in useEffect/callbacks
    const userRef = useRef(user);
    const currentPriceRef = useRef(currentPrice);

    useEffect(() => {
        userRef.current = user;
    }, [user]);

    useEffect(() => {
        currentPriceRef.current = currentPrice;
    }, [currentPrice]);

    // 1. 市場データの購読 (Realtime Subscription)
    useEffect(() => {
        const fetchInitialState = async () => {
            const { data, error } = await supabase
                .from('market_state')
                .select('*')
                .eq('id', 1)
                .single();

            if (data && !error) {
                applyMarketState(data);
                // 初期ロード時に古い場合は更新を試みる(Gap Filling)
                checkAndFillGap(data);
            }
        };

        fetchInitialState();

        const subscription = supabase
            .channel('market_updates')
            .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'market_state', filter: 'id=eq.1' }, (payload) => {
                const newState = payload.new as MarketStateRow;
                applyMarketState(newState);
            })
            .subscribe();

        return () => {
            subscription.unsubscribe();
        };
    }, []);

    const applyMarketState = (state: MarketStateRow) => {
        setCurrentPrice(prev => {
            setLastPrice(prev); // 直前の価格を保存
            return Number(state.current_price);
        });
        setIsPaused(state.is_paused);
        setUpdateInterval(state.update_interval);
        if (state.volatility_table) {
            setVolatilityTable(state.volatility_table);
        }

        // 次回の更新予定時刻を設定
        const lastUpdated = new Date(state.last_updated_at).getTime();
        nextUpdateRef.current = lastUpdated + state.update_interval;

        // 履歴に追加（本当はprice_historyテーブルを使うのがベストだが簡易的にstateで管理）
        setPriceHistory(prev => {
            const newPoint = { time: state.last_updated_at, price: Number(state.current_price) };
            const newHistory = [...prev, newPoint].slice(-MAX_HISTORY_POINTS);
            return newHistory;
        });
    };

    // 2. カウントダウンとGap Fillingトリガー
    useEffect(() => {
        const timer = setInterval(() => {
            const now = Date.now();
            const timeLeft = Math.max(0, Math.ceil((nextUpdateRef.current - now) / 1000));
            setCountdown(timeLeft);

            // 時間が来たら、かつ自分がアクティブなら更新を試みる
            // 競合は気にしない（誰かが成功すればRealtimeで全員に飛ぶ）
            if (now >= nextUpdateRef.current && !isPaused) {
                // Update trigger (only one client needs to succeed)
                performMarketUpdate();
                // 次のチェックまで少し待つ（連続実行防止）
                nextUpdateRef.current = now + updateInterval;
            }
        }, 1000);

        return () => clearInterval(timer);
    }, [isPaused, updateInterval]);


    const performMarketUpdate = async () => {
        // 最新の状態を取得してロック的なことを確認してから更新
        const { data: currentState } = await supabase
            .from('market_state')
            .select('*')
            .eq('id', 1)
            .single();

        if (!currentState) return;

        const lastUpdated = new Date(currentState.last_updated_at).getTime();
        const now = Date.now();

        // まだ更新タイミングでなければスキップ (他の誰かが更新済みの場合など)
        if (now - lastUpdated < currentState.update_interval) {
            nextUpdateRef.current = lastUpdated + currentState.update_interval;
            return;
        }

        // 価格計算
        const newPrice = calculateNewPrice(Number(currentState.current_price), currentState.volatility_table || volatilityTable);

        // DB更新
        await supabase
            .from('market_state')
            .update({
                current_price: newPrice,
                last_updated_at: new Date().toISOString()
            })
            .eq('id', 1);

        // 自動取引実行判定（各クライアントで実行すると重複するので、これは難しい...
        // 今回はシンプルに「自分の注文は自分のブラウザで判定」する方式にする。
        // 本当はサーバーサイドでやるべきだが、クライアントベースなら
        // 「価格が変わった瞬間」にuseEffectで検知して処理するのが良い）
    };

    const checkAndFillGap = async (state: MarketStateRow) => {
        // Gap Filling: アプリ起動時に時間が空きすぎていたら埋める
        // 今回はシンプルに「最新にする」だけにする（履歴の遡及計算は複雑になるため省略）
        const lastUpdated = new Date(state.last_updated_at).getTime();
        const now = Date.now();

        if (!state.is_paused && now - lastUpdated > state.update_interval) {
            performMarketUpdate();
        }
    };

    // 3. 価格変動時の自動取引実行 (Client Side)
    useEffect(() => {
        if (!processOrderExecution.current) {
            processOrderExecution.current = true;
            executeOrders();
            // 少し待ってからフラグ解除（Reactの二重発火防止）
            setTimeout(() => { processOrderExecution.current = false; }, 500);
        }
    }, [currentPrice]); // 価格が変わるたびにチェック

    const processOrderExecution = useRef(false);

    const executeOrders = () => {
        if (!userRef.current || orders.length === 0) return;

        const executedOrders: string[] = [];
        const results: { success: boolean; message: string }[] = [];
        let updatedBalance = userRef.current.balance;
        let updatedCoins = userRef.current.coins;
        const currentPrincipal = userRef.current.principalAmount || userRef.current.initialBalance;

        // DB操作が必要なので非同期関数でラップして実行する必要があるが、
        // useEffect内なので、ここではUserの残高計算だけ行い、DB更新はまとめて行う

        // ...簡易実装: このロジックは自動取引機能そのものだが、State管理になっているordersは
        // ページリロードで消えてしまう（localStorageでないため）。
        // 本格対応ならordersテーブルが必要だが、元の要件のscopeを鑑み、今回は「開いている間だけ有効」とするか、
        // 余裕があればordersテーブルを作る。
        // -> タスクとして複雑になりすぎるので、ordersはlocal state (メモリ) のままとする。
        // -> つまりブラウザを閉じると消える。

        // ... (自動取引ロジックは既存のものを流用し、updateUserだけPromise対応する)

        orders.forEach(order => {
            // ... ロジックは既存と同じ ...
            // ただし、Adminは残高∞なので売買し放題にならないよう注意（Adminパネルで操作するので自動取引はあまり使わない想定）

            let executed = false;
            let totalValue = 0;

            if (order.type === 'buy' && currentPrice <= order.targetPrice) {
                totalValue = currentPrice * order.amount;
                if (userRef.current!.isAdmin || totalValue <= updatedBalance) {
                    if (!userRef.current!.isAdmin) updatedBalance -= totalValue;
                    updatedCoins += order.amount;
                    executed = true;
                    results.push({ success: true, message: `自動注文（買い）が約定しました: ${order.amount}C @ ${formatCurrency(currentPrice)}` });
                    // DBに保存
                    addTransaction('buy', order.amount, currentPrice);
                } else {
                    results.push({ success: false, message: `自動注文（買い）失敗: 残高不足` });
                    executed = true; // 失敗してもオーダーは削除する仕様
                }
            } else if (order.type === 'sell' && currentPrice >= order.targetPrice) {
                totalValue = currentPrice * order.amount;
                if (order.amount <= updatedCoins) {
                    if (!userRef.current!.isAdmin) updatedBalance += totalValue;
                    updatedCoins -= order.amount;
                    executed = true;
                    results.push({ success: true, message: `自動注文（売り）が約定しました: ${order.amount}C @ ${formatCurrency(currentPrice)}` });
                    addTransaction('sell', order.amount, currentPrice);
                } else {
                    results.push({ success: false, message: `自動注文（売り）失敗: コイン不足` });
                    executed = true;
                }
            }

            if (executed) {
                executedOrders.push(order.id);
            }
        });

        if (executedOrders.length > 0) {
            setOrders(prev => prev.filter(o => !executedOrders.includes(o.id)));
            setOrderExecutionResults(prev => [...prev, ...results]);

            // ユーザー情報更新 (Promiseだが待たなくて良い)
            updateUser({ balance: updatedBalance, coins: updatedCoins });
        }
    };

    // 4. クライアント関数実装 (Buy/Sell)
    const buy = (amount: number) => {
        if (!user) return { success: false, error: 'ログインしてください' };

        const totalCost = amount * currentPrice;
        if (!user.isAdmin && user.balance < totalCost) {
            return { success: false, error: '残高が不足しています' };
        }

        // DB更新
        updateUser({
            balance: user.isAdmin ? Infinity : user.balance - totalCost,
            coins: user.coins + amount
        });

        addTransaction('buy', amount, currentPrice);

        return { success: true };
    };

    const sell = (amount: number) => {
        if (!user) return { success: false, error: 'ログインしてください' };

        if (user.coins < amount) {
            return { success: false, error: 'コインが不足しています' };
        }

        const totalValue = amount * currentPrice;

        updateUser({
            balance: user.isAdmin ? Infinity : user.balance + totalValue,
            coins: user.coins - amount
        });

        addTransaction('sell', amount, currentPrice);

        return { success: true };
    };

    // 取引履歴の取得（自分の分だけ）
    useEffect(() => {
        if (!user) {
            setTransactions([]);
            return;
        }

        const fetchTransactions = async () => {
            const { data } = await supabase
                .from('transactions')
                .select('*')
                .or(`user_id.eq.${user.id},counterparty_name.eq.${user.name}`)
                .order('created_at', { ascending: false })
                .limit(50);

            if (data) {
                setTransactions(data.map(mapTransaction));
            }
        };

        fetchTransactions();

        // リアルタイム購読（自分の取引が増えたら）
        const subscription = supabase
            .channel(`txns_${user.id}`)
            .on('postgres_changes', {
                event: 'INSERT',
                schema: 'public',
                table: 'transactions',
                filter: `user_id=eq.${user.id}`
            }, (payload) => {
                const newTx = mapTransaction(payload.new as TransactionRow);
                setTransactions(prev => [newTx, ...prev]);
            })
            // 送金受け取り（自分の名前がcounterpartyに入ってるもの）はfilterが難しいので
            // 定期フェッチか、全体のINSERT監視でフィルタリングする
            // ここでは簡易的に「自分関連の変更」を検知するのは難しいので、MarketState更新タイミング等で再取得するのも手だが、
            // Supabase RealtimeはOR conditions for filtersをサポートしていない場合がある。
            // 確実なのは、送金を受け取ったとき（balanceが増えたとき）にtransactionも再取得すること。
            .subscribe();

        return () => {
            subscription.unsubscribe();
        };
    }, [user, user?.balance]); // balanceが変わったら履歴も更新（送金受け取り検知のため）


    // Helper functions
    const addTransaction = async (type: 'buy' | 'sell' | 'transfer_in' | 'transfer_out', amount: number, price: number, counterparty?: string) => {
        if (!user) return;

        const total = type === 'transfer_out' ? amount : amount * price;

        await supabase.from('transactions').insert([{
            user_id: user.id, // transfer_inの場合は送信者IDだが、ここでは「操作した人」のIDで記録し、ビューで工夫する
            // 修正: transactionsテーブルのuser_idは「記録の主体」。
            // 送金の場合、送信元と送信先で2レコード作るのがRDB的には正しいが、
            // 今回は1レコードで「送信者 -> 受信者」を表す形にするか、あるいはクライアントが2回insertするか。
            // クライアント2回insertは整合性が怖い。
            // ここではシンプルに「自分の履歴」としてinsertする。
            type,
            amount: type.includes('transfer') ? amount : amount, // transferならamountは金額
            price: type.includes('transfer') ? null : price,
            total,
            counterparty_name: counterparty
        }]);
    };

    const mapTransaction = (row: TransactionRow): Transaction => ({
        id: row.id,
        userId: row.user_id || '',
        type: row.type as any,
        amount: row.amount,
        price: row.price || 0,
        total: row.total,
        timestamp: new Date(row.created_at).getTime(),
        counterpartyName: row.counterparty_name || undefined
    });

    // 管理者機能
    const updateMarketSettings = async (settings: Partial<MarketSettings>) => {
        const updates: any = {};
        if (settings.isMarketPaused !== undefined) updates.is_paused = settings.isMarketPaused;
        if (settings.updateInterval !== undefined) updates.update_interval = settings.updateInterval;
        if (settings.volatilityTable !== undefined) updates.volatility_table = settings.volatilityTable;

        await supabase.from('market_state').update(updates).eq('id', 1);
        // ローカルstateはRealtime購読で更新されるのでここでは何もしない
    };

    const resetMarketSettings = async () => {
        await supabase.from('market_state').update({
            is_paused: false,
            update_interval: 10000,
            volatility_table: DEFAULT_GLOBAL_STATE.volatilityTable,
            current_price: 10000 // 価格もリセット
        }).eq('id', 1);
    };

    const getVolatilityTable = () => volatilityTable;

    // Local Logic (Orders - memory only)
    const addOrder = (order: Omit<Order, 'id' | 'createdAt'>) => {
        const newOrder: Order = {
            ...order,
            id: crypto.randomUUID(),
            createdAt: Date.now(),
        };
        setOrders(prev => [...prev, newOrder]);
        return { success: true };
    };

    const cancelOrder = (orderId: string) => {
        setOrders(prev => prev.filter(o => o.id !== orderId));
    };

    const clearExecutionResults = () => setOrderExecutionResults([]);

    return (
        <MarketContext.Provider value={{
            currentPrice,
            priceHistory,
            trend,
            isPaused,
            updateInterval,
            transactions,
            buy,
            sell,
            orders,
            addOrder,
            cancelOrder,
            countdown,
            orderExecutionResults,
            clearExecutionResults,
            updateMarketSettings,
            resetMarketSettings,
            getVolatilityTable,
            addTransaction
        }}>
            {children}
        </MarketContext.Provider>
    );
}

export function useMarket() {
    const context = useContext(MarketContext);
    if (context === undefined) {
        throw new Error('useMarket must be used within a MarketProvider');
    }
    return context;
}

// Utils
function formatCurrency(num: number): string {
    return new Intl.NumberFormat('ja-JP', { style: 'currency', currency: 'JPY' }).format(num);
}

function calculateNewPrice(currentPrice: number, table: VolatilityTier[]): number {
    const rand = Math.random();
    let accumulatedChance = 0;

    for (const tier of table) {
        accumulatedChance += tier.chance;
        if (rand <= accumulatedChance) {
            const range = tier.max - tier.min;
            const changePercent = tier.min + (Math.random() * range);
            // 変動率を適用
            // 例: -0.05 なら 0.95倍
            let newPrice = currentPrice * (1 + changePercent);

            // 最低価格保証 (1円)
            if (newPrice < 1) newPrice = 1;

            // 小数点以下丸め
            return Math.floor(newPrice);
        }
    }
    return currentPrice;
}
