import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

// 数値をカンマ区切りでフォーマット
export function formatNumber(num: number | null | undefined, decimals: number = 0): string {
    if (num == null || isNaN(num)) {
        return '0';
    }
    return num.toLocaleString('ja-JP', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    });
}

// 通貨（円）としてフォーマット
export function formatCurrency(num: number | null | undefined): string {
    if (num == null || isNaN(num)) {
        return '¥0';
    }
    return `¥${formatNumber(Math.floor(num))}`;
}

// パーセンテージとしてフォーマット
export function formatPercent(num: number | null | undefined): string {
    if (num == null || isNaN(num)) {
        return '+0.00%';
    }
    const sign = num >= 0 ? '+' : '';
    return `${sign}${num.toFixed(2)}%`;
}

// コイン数量をフォーマット（最大6桁まで表示、末尾のゼロは削除）
export function formatCoinAmount(num: number | null | undefined): string {
    if (num == null || isNaN(num)) {
        return '0';
    }
    // 浮動小数点誤差を丸める
    const rounded = Math.round(num * 1000000) / 1000000;
    // 必要な桁数だけ表示（末尾のゼロは削除）
    if (rounded === 0) return '0';
    const fixed = rounded.toFixed(6);
    return fixed.replace(/\.?0+$/, '');
}
