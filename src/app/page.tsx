'use client';

import { useAuth } from "@/contexts/AuthContext";
import { RegisterForm } from "@/components/RegisterForm";
import { Dashboard } from "@/components/Dashboard";
import { Sparkles } from "lucide-react";

export default function Home() {
    const { user, isLoading } = useAuth();

    // Loading state
    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
                <div className="flex flex-col items-center gap-4">
                    <div className="p-4 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl shadow-lg animate-pulse">
                        <Sparkles className="w-8 h-8 text-white" />
                    </div>
                    <p className="text-white/60 text-sm">読み込み中...</p>
                </div>
            </div>
        );
    }

    // Show register form if not logged in
    if (!user) {
        return <RegisterForm />;
    }

    // Show dashboard if logged in
    return <Dashboard />;
}
