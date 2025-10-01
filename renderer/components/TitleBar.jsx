import React, { useState, useEffect } from 'react';
import { Minus, Square, X, Globe, Settings } from 'lucide-react';

const TitleBar = ({ onOpenGlobalLaunchOptions, onOpenSettings }) => {
    const [isMaximized, setIsMaximized] = useState(false);

    useEffect(() => {
        // 初期状態の取得
        checkMaximizedState();
    }, []);

    const checkMaximizedState = async () => {
        try {
            const maximized = await window.electronAPI.window.isMaximized();
            setIsMaximized(maximized);
        } catch (error) {
            console.error('最大化状態の取得に失敗:', error);
        }
    };

    const handleMinimize = async () => {
        try {
            await window.electronAPI.window.minimize();
        } catch (error) {
            console.error('最小化に失敗:', error);
        }
    };

    const handleMaximize = async () => {
        try {
            await window.electronAPI.window.maximize();
            // 状態を更新
            setTimeout(checkMaximizedState, 100);
        } catch (error) {
            console.error('最大化に失敗:', error);
        }
    };

    const handleClose = async () => {
        try {
            await window.electronAPI.window.close();
        } catch (error) {
            console.error('ウィンドウクローズに失敗:', error);
        }
    };
    return (
        <header className="fixed inset-x-0 top-0 z-50">
            <div className="mx-3 mt-3 rounded-2xl border border-white/10 bg-background/80 backdrop-blur-xl shadow-lg shadow-black/30">
                <div
                    className="flex h-12 items-center justify-between px-5"
                    style={{ WebkitAppRegion: 'drag' }}
                >
                    <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-background shadow-md shadow-accent/40">
                            <span className="text-base">🚀</span>
                        </div>
                        <div className="flex flex-col leading-none">
                            <span className="text-sm font-semibold tracking-wide text-foreground/90">VRCQL</span>
                            <span className="text-[11px] uppercase tracking-[0.26em] text-muted-foreground/80">VRChat Quick Launcher</span>
                        </div>
                        {/* Inline quick actions next to app name */}
                        <div className="ml-1 hidden items-center gap-1 sm:flex" style={{ WebkitAppRegion: 'no-drag' }}>
                            <TitleBarButton
                                label="グローバル起動設定"
                                onClick={typeof onOpenGlobalLaunchOptions === 'function' ? onOpenGlobalLaunchOptions : undefined}
                            >
                                <Globe className="h-3.5 w-3.5" />
                            </TitleBarButton>
                            <TitleBarButton
                                label="設定"
                                onClick={typeof onOpenSettings === 'function' ? onOpenSettings : undefined}
                            >
                                <Settings className="h-3.5 w-3.5" />
                            </TitleBarButton>
                        </div>
                    </div>

                    <div className="flex items-center gap-1" style={{ WebkitAppRegion: 'no-drag' }}>
                        <TitleBarButton label="最小化" onClick={handleMinimize}>
                            <Minus className="h-3.5 w-3.5" />
                        </TitleBarButton>
                        <TitleBarButton
                            label={isMaximized ? '元に戻す' : '最大化'}
                            onClick={handleMaximize}
                        >
                            {isMaximized ? (
                                <div className="relative h-3.5 w-3.5">
                                    <Square className="absolute inset-0 h-3.5 w-3.5" />
                                    <Square className="absolute left-1 top-1 h-3.5 w-3.5 text-foreground/40" />
                                </div>
                            ) : (
                                <Square className="h-3.5 w-3.5" />
                            )}
                        </TitleBarButton>
                        <TitleBarButton label="閉じる" variant="danger" onClick={handleClose}>
                            <X className="h-3.5 w-3.5" />
                        </TitleBarButton>
                    </div>
                </div>
            </div>
        </header>
    );
};

const TitleBarButton = ({ children, label, variant = 'default', onClick }) => (
    <button
        type="button"
        className={`flex h-9 w-10 items-center justify-center rounded-xl text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
            variant === 'danger'
                ? 'text-white/90 hover:bg-red-500/90 hover:text-white'
                : 'text-foreground/80 hover:bg-white/10 hover:text-foreground'
        }`}
        onClick={onClick}
        title={label}
        style={{ WebkitAppRegion: 'no-drag' }}
    >
        {children}
    </button>
);

export default TitleBar;