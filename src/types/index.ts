// User type definition
export interface User {
    id: string;
    name: string;
    password: string;
    balance: number; // JPY
    coins: number; // Shiba-koku Coin
    initialBalance: number; // 初期所持金（損益計算用）
    principalAmount: number; // 元本（純粋な損益計算用）
    createdAt: number;
    isAdmin?: boolean; // 管理者フラグ
}

// Transaction type definition
export interface Transaction {
    id: string;
    userId: string;
    type: 'buy' | 'sell' | 'transfer_in' | 'transfer_out';
    amount: number; // コイン数 or JPY（送金の場合）
    price: number; // 取引時の1コインあたりの価格
    total: number; // 取引総額
    timestamp: number;
    counterpartyName?: string; // 送金相手のユーザー名
}

// Price history data point
export interface PriceHistoryPoint {
    time: string; // ISO string
    price: number;
}

// ボラティリティテーブルの1エントリ
export interface VolatilityTier {
    chance: number; // 確率 (0-1)
    min: number;    // 最小変動率
    max: number;    // 最大変動率
}

// デフォルトボラティリティテーブル
export const DEFAULT_VOLATILITY_TABLE: VolatilityTier[] = [
    { chance: 0.68, min: -0.03, max: 0.03 },
    { chance: 0.25, min: -0.05, max: 0.05 },
    { chance: 0.05, min: -0.08, max: 0.08 },
    { chance: 0.01, min: -0.11, max: 0.11 },
    { chance: 0.005, min: -0.15, max: 0.15 },
    { chance: 0.003, min: -0.18, max: 0.18 },
    { chance: 0.001, min: -0.25, max: 0.25 },
    { chance: 0.0005, min: -0.30, max: 0.30 },
    { chance: 0.0003, min: -0.40, max: 0.40 },
    { chance: 0.0002, min: -0.50, max: 0.50 },
];

// グローバル市場状態 (Single Source of Truth)
export interface GlobalState {
    // 市場データ（全員共通）
    currentPrice: number;
    history: PriceHistoryPoint[]; // 直近1時間分
    lastUpdatedTimestamp: number; // 最終更新時のUNIX時間

    // 管理者設定
    isMarketPaused: boolean;
    updateInterval: number; // ms
    volatilityTable: VolatilityTier[];
}

// デフォルトのグローバル状態
export const DEFAULT_GLOBAL_STATE: GlobalState = {
    currentPrice: 10000,
    history: [],
    lastUpdatedTimestamp: Date.now(),
    isMarketPaused: false,
    updateInterval: 10000,
    volatilityTable: DEFAULT_VOLATILITY_TABLE,
};

// localStorageキー
export const GLOBAL_STATE_KEY = 'SHIBA_GLOBAL_STATE';

// Period comparison options
export type ComparisonPeriod =
    | 'previous' // 前回比 (10秒前)
    | '5min'     // 5分前比
    | '10min'    // 10分前比
    | '30min'    // 30分前比
    | '1hour';   // 1時間前比

// Period labels in Japanese
export const PERIOD_LABELS: Record<ComparisonPeriod, string> = {
    previous: '前回比',
    '5min': '5分前比',
    '10min': '10分前比',
    '30min': '30分前比',
    '1hour': '1時間前比',
};

// Period in milliseconds
export const PERIOD_MS: Record<ComparisonPeriod, number> = {
    previous: 10 * 1000, // 10秒
    '5min': 5 * 60 * 1000,
    '10min': 10 * 60 * 1000,
    '30min': 30 * 60 * 1000,
    '1hour': 60 * 60 * 1000,
};

// Auto-trade order type definition
export interface AutoOrder {
    id: string;
    targetPrice: number; // 目標価格 (JPY)
    amount: number; // 取引数量 (Coin)
    type: 'buy' | 'sell'; // 売買タイプ
    createdAt: number; // 作成日時
}

export type Order = AutoOrder; // Alias for consistency

// Market Context Data Type
export interface MarketData {
    currentPrice: number;
    priceHistory: PriceHistoryPoint[];
    trend: 'up' | 'down' | 'stable';
    isPaused: boolean;
    updateInterval: number;
    transactions: Transaction[];
}

export interface MarketSettings {
    isMarketPaused: boolean;
    updateInterval: number;
    volatilityTable: VolatilityTier[];
}

// Toast notification type
export type ToastType = 'success' | 'error' | 'info';

export interface Toast {
    id: string;
    type: ToastType;
    message: string;
}

// 保留中の送金データ
export interface PendingTransfer {
    id: string;
    senderName: string;    // 送信者のユーザー名
    receiverName: string;  // 受信者のユーザー名
    amount: number;        // 送金金額 (JPY)
    passcode: string;      // 送受信パスコード
    createdAt: number;     // 作成日時
}

// 管理者認証情報
export const ADMIN_CREDENTIALS = {
    name: 'kanrisha',
    password: 'TakeIchika0427',
};

// 初期設定
export const INITIAL_BALANCE = 200000;
export const INITIAL_PRICE = 10000;
export const MAX_HISTORY_POINTS = 360; // 1時間分 (10秒 × 360)
