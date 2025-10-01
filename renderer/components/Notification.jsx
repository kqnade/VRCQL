import React, { useEffect } from 'react';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';

const notificationPresets = {
    success: {
        icon: CheckCircle2,
        accent: 'from-emerald-400/25 via-emerald-500/15 to-emerald-500/10',
        glow: 'shadow-[0_18px_35px_rgba(16,185,129,0.25)] text-emerald-100',
        chip: 'bg-emerald-500/20 text-emerald-200',
    },
    error: {
        icon: XCircle,
        accent: 'from-rose-500/30 via-rose-500/20 to-rose-500/10',
        glow: 'shadow-[0_18px_35px_rgba(244,63,94,0.25)] text-rose-100',
        chip: 'bg-rose-500/20 text-rose-200',
    },
    warning: {
        icon: AlertTriangle,
        accent: 'from-amber-400/30 via-amber-400/20 to-amber-400/10',
        glow: 'shadow-[0_18px_35px_rgba(251,191,36,0.22)] text-amber-100',
        chip: 'bg-amber-400/20 text-amber-200',
    },
    info: {
        icon: Info,
        accent: 'from-sky-400/30 via-sky-400/20 to-sky-400/10',
        glow: 'shadow-[0_18px_35px_rgba(56,189,248,0.22)] text-sky-100',
        chip: 'bg-sky-400/25 text-sky-200',
    },
};

const Notification = ({ message, type = 'info', onClose }) => {
    useEffect(() => {
        const timer = setTimeout(() => {
            onClose();
        }, 4800);

        return () => clearTimeout(timer);
    }, [onClose]);

    const preset = notificationPresets[type] || notificationPresets.info;
    const Icon = preset.icon;

    return (
        <div className="pointer-events-auto fixed right-6 top-6 z-[1200] flex w-[360px] max-w-[90vw] animate-in fade-in slide-in-from-right-10">
            <div
                className={`relative w-full overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br ${preset.accent} ${preset.glow}`}
            >
                <div className="absolute -right-10 -top-14 h-32 w-32 rounded-full bg-white/10 blur-3xl" />
                <div className="relative flex w-full items-start gap-4 px-5 py-4">
                    <div className="mt-1 flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-background/40">
                        <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1 space-y-1 text-sm leading-relaxed text-white/90">
                        <span className={`badge-soft ${preset.chip}`}>{type.toUpperCase()}</span>
                        <div className="text-[0.95rem] font-medium text-white/95">{message}</div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="mt-1 flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-background/50 text-white/60 transition-all hover:bg-white/10 hover:text-white"
                        aria-label="通知を閉じる"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Notification;