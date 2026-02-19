'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User } from '@/types';
import { ADMIN_CREDENTIALS, INITIAL_BALANCE } from '@/types';
import { supabase } from '@/lib/supabase';

// 非同期関数を含む型定義に変更
interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    isAdmin: boolean;
    register: (name: string, password: string) => Promise<{ success: boolean; error?: string }>;
    login: (name: string, password: string) => Promise<{ success: boolean; error?: string }>;
    logout: () => void;
    updateUser: (updates: Partial<User>) => Promise<void>;
    findUserByName: (name: string) => Promise<User | null>;
    updateUserByName: (name: string, updates: Partial<User>) => Promise<void>;
    getAllUsers: () => Promise<User[]>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const CURRENT_USER_KEY = 'shiba-koku-current-user-id';

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // 管理者判定
    const isAdmin = user?.name === ADMIN_CREDENTIALS.name;

    // Load current user from localStorage (ID only) and fetch from Supabase
    useEffect(() => {
        const initAuth = async () => {
            const storedUserId = localStorage.getItem(CURRENT_USER_KEY);
            if (storedUserId) {
                const { data, error } = await supabase
                    .from('users')
                    .select('*')
                    .eq('id', storedUserId)
                    .single();

                if (data && !error) {
                    setUser(mapUser(data));
                }
            }
            setIsLoading(false);
        };
        initAuth();
    }, []);

    // DBのカラム名をアプリの型にマッピング
    const mapUser = (data: any): User => ({
        id: data.id,
        name: data.name,
        password: data.password,
        balance: Number(data.balance),
        coins: Number(data.coins),
        initialBalance: Number(data.initial_balance),
        principalAmount: Number(data.principal_amount),
        isAdmin: data.is_admin,
        createdAt: new Date(data.created_at).getTime(),
    });

    const snakeCaseData = (user: User) => ({
        // idは自動生成またはそのまま
        name: user.name,
        password: user.password,
        balance: user.balance,
        coins: user.coins,
        initial_balance: user.initialBalance,
        principal_amount: user.principalAmount,
        is_admin: user.isAdmin,
        // created_atは自動生成
    });

    const register = useCallback(async (name: string, password: string): Promise<{ success: boolean; error?: string }> => {
        // Check if username already exists
        const { data: existingUser } = await supabase
            .from('users')
            .select('id')
            .eq('name', name)
            .single();

        if (existingUser) {
            return { success: false, error: '既存のアカウント名のため使用できません' };
        }

        // 管理者アカウントの特別処理
        const isAdminAccount = name === ADMIN_CREDENTIALS.name && password === ADMIN_CREDENTIALS.password;

        const newUserInitial = {
            name,
            password,
            balance: isAdminAccount ? Infinity : INITIAL_BALANCE,
            coins: 0,
            initial_balance: INITIAL_BALANCE,
            principal_amount: INITIAL_BALANCE,
            is_admin: isAdminAccount,
        };

        const { data, error } = await supabase
            .from('users')
            .insert([newUserInitial])
            .select()
            .single();

        if (error || !data) {
            return { success: false, error: error?.message || 'アカウント作成に失敗しました' };
        }

        const newUser = mapUser(data);
        localStorage.setItem(CURRENT_USER_KEY, newUser.id);
        setUser(newUser);

        return { success: true };
    }, []);

    const login = useCallback(async (name: string, password: string): Promise<{ success: boolean; error?: string }> => {
        // 管理者の初回ログイン（まだ登録されていない場合は自動登録）
        if (name === ADMIN_CREDENTIALS.name && password === ADMIN_CREDENTIALS.password) {
            const { data: adminExists } = await supabase
                .from('users')
                .select('id')
                .eq('name', ADMIN_CREDENTIALS.name)
                .single();

            if (!adminExists) {
                await register(name, password);
                return { success: true };
            }
        }

        const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('name', name)
            .eq('password', password) // 注意: 本番ではハッシュ化推奨
            .single();

        if (error || !data) {
            return { success: false, error: 'アカウント名またはパスワードが正しくありません' };
        }

        const loggedInUser = mapUser(data);

        // 管理者の残高を常にInfinityに（表示上だけでなくDBも更新等はupdateUserで制御）
        if (loggedInUser.isAdmin) {
            loggedInUser.balance = Infinity;
        }

        localStorage.setItem(CURRENT_USER_KEY, loggedInUser.id);
        setUser(loggedInUser);

        return { success: true };
    }, [register]);

    const logout = useCallback(() => {
        localStorage.removeItem(CURRENT_USER_KEY);
        setUser(null);
    }, []);

    const updateUser = useCallback(async (updates: Partial<User>) => {
        if (!user) return;

        // 管理者の残高は変更しない
        if (user.isAdmin && updates.balance !== undefined) {
            delete updates.balance;
        }

        // ローカルstate更新（即時反映のため）
        const updatedLocalUser = { ...user, ...updates };
        setUser(updatedLocalUser);

        // DB更新用のオブジェクト作成
        const dbUpdates: any = {};
        if (updates.balance !== undefined) dbUpdates.balance = updates.balance;
        if (updates.coins !== undefined) dbUpdates.coins = updates.coins;
        if (updates.principalAmount !== undefined) dbUpdates.principal_amount = updates.principalAmount;

        if (Object.keys(dbUpdates).length > 0) {
            await supabase
                .from('users')
                .update(dbUpdates)
                .eq('id', user.id);
        }
    }, [user]);

    const findUserByName = useCallback(async (name: string): Promise<User | null> => {
        const { data } = await supabase
            .from('users')
            .select('*')
            .eq('name', name)
            .single();

        return data ? mapUser(data) : null;
    }, []);

    const updateUserByName = useCallback(async (name: string, updates: Partial<User>) => {
        // 管理者の残高は変更しない
        if (name === ADMIN_CREDENTIALS.name && updates.balance !== undefined) {
            delete updates.balance;
        }

        const dbUpdates: any = {};
        if (updates.balance !== undefined) dbUpdates.balance = updates.balance;
        if (updates.coins !== undefined) dbUpdates.coins = updates.coins;
        if (updates.principalAmount !== undefined) dbUpdates.principal_amount = updates.principalAmount;

        if (Object.keys(dbUpdates).length > 0) {
            await supabase
                .from('users')
                .update(dbUpdates)
                .eq('name', name);

            // 自分自身ならstateも更新
            if (user && user.name === name) {
                const { data } = await supabase.from('users').select('*').eq('id', user.id).single();
                if (data) setUser(mapUser(data));
            }
        }
    }, [user]);

    const getAllUsers = useCallback(async (): Promise<User[]> => {
        const { data } = await supabase
            .from('users')
            .select('*')
            .order('created_at', { ascending: false });

        return data ? data.map(mapUser) : [];
    }, []);

    return (
        <AuthContext.Provider value={{
            user,
            isLoading,
            isAdmin,
            register,
            login,
            logout,
            updateUser,
            findUserByName,
            updateUserByName,
            getAllUsers
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
