import React, { useCallback, useMemo, useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from './ui/Dialog.jsx';
import { Button } from './ui/Button.jsx';
import { Input } from './ui/Input.jsx';
import { FolderOpen, Globe2, Github, ShieldCheck, Cpu, Cog, Sun } from 'lucide-react';

const SettingsModal = ({ open, onOpenChange, onSave, initialSettings = {}, onClose }) => {
    const [formData, setFormData] = useState({
        launchPath: initialSettings.launchPath || '',
        backgroundImagePath: initialSettings.backgroundImagePath || '',
        backgroundImageOpacity: initialSettings.backgroundImageOpacity ?? 25,
        backgroundImageBlur: initialSettings.backgroundImageBlur ?? 0,
        backgroundImageBrightness: initialSettings.backgroundImageBrightness ?? 100,
    });
    const [isSaving, setIsSaving] = useState(false);

    const effectiveOpen = open ?? true;

    const handleClose = useCallback(() => {
        if (typeof onOpenChange === 'function') {
            onOpenChange(false);
        }
        if (typeof onClose === 'function') {
            onClose();
        }
    }, [onClose, onOpenChange]);

    const handleDialogChange = useCallback(
        (nextOpen) => {
            if (!nextOpen) {
                handleClose();
            } else if (typeof onOpenChange === 'function') {
                onOpenChange(nextOpen);
            }
        },
        [handleClose, onOpenChange]
    );

    const handleSelectVRChatPath = async () => {
        try {
            const result = await window.electronAPI.system.selectFile({
                title: 'launch.exe を選択してください',
                filters: [
                    { name: 'VRChat ランチャー (launch.exe)', extensions: ['exe'] },
                    { name: 'すべてのファイル', extensions: ['*'] },
                ],
            });

            if (result) {
                setFormData((prev) => ({ ...prev, launchPath: result }));
            }
        } catch (error) {
            console.error('ファイル選択エラー:', error);
        }
    };

    const handleSelectBackgroundImage = async () => {
        try {
            const result = await window.electronAPI.system.selectFile({
                title: '背景画像を選択',
                filters: [
                    { name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp'] },
                    { name: 'All Files', extensions: ['*'] },
                ],
            });
            if (result) {
                setFormData((prev) => ({ ...prev, backgroundImagePath: result }));
            }
        } catch (error) {
            console.error('背景画像選択エラー:', error);
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        try {
            setIsSaving(true);
            await onSave(formData);
            handleClose();
        } finally {
            setIsSaving(false);
        }
    };

    const quickLinks = useMemo(
        () => [
            {
                label: 'VRChat公式サイト',
                icon: Globe2,
                action: () => window.electronAPI.system.openExternal('https://hello.vrchat.com/'),
            },
            {
                label: 'GitHub (VRCQL)',
                icon: Github,
                action: () => window.electronAPI.system.openExternal('https://github.com/kqnade/VRCQL'),
            },
        ],
        []
    );

    const installHints = useMemo(
        () => [
            {
                vendor: 'Steam',
                path: 'C:/Program Files (x86)/Steam/steamapps/common/VRChat/launch.exe',
            },
            {
                vendor: 'Oculus',
                path: 'C:/Program Files/Oculus/Software/Software/vrchat-vrchat/launch.exe',
            },
        ],
        []
    );

    return (
        <Dialog open={effectiveOpen} onOpenChange={handleDialogChange}>
            <DialogContent className="max-w-xl space-y-6 bg-background">
                <DialogHeader className="space-y-3">
                    <span className="badge-soft w-fit bg-accent/30 text-accent-foreground/90">SETTINGS</span>
                    <DialogTitle className="text-2xl font-semibold text-foreground">ランチャー設定</DialogTitle>
                    <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
                        VRChatのSteamランチャー(launch.exe)のパスや背景画像・トーン設定を管理します。
                    </DialogDescription>
                </DialogHeader>

                <form className="space-y-6" onSubmit={handleSubmit}>
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-5 shadow-inner-card">
                        <div className="flex items-center gap-3 pb-4">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent">
                                <Cog className="h-5 w-5" />
                            </div>
                            <div>
                                <h3 className="text-base font-semibold text-foreground">VRChat Launcher (launch.exe)</h3>
                                <p className="text-xs text-muted-foreground/80">
                                    SteamのVRChatランチャー (launch.exe) を指定してください
                                </p>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
                                LAUNCH.EXE PATH
                            </label>
                            <div className="flex flex-col gap-2 sm:flex-row">
                                <Input
                                    name="launchPath"
                                    value={formData.launchPath}
                                    onChange={(event) =>
                                        setFormData((prev) => ({ ...prev, launchPath: event.target.value }))
                                    }
                                    placeholder="D:/SteamLibrary/steamapps/common/VRChat/launch.exe"
                                    className="bg-background/60"
                                    disabled={isSaving}
                                />
                                <Button
                                    type="button"
                                    onClick={handleSelectVRChatPath}
                                    variant="outline"
                                    className="flex w-full items-center justify-center gap-2 border-white/10 bg-white/5 text-sm text-white/90 backdrop-blur hover:bg-white/10 sm:w-40"
                                    disabled={isSaving}
                                >
                                    <FolderOpen className="h-4 w-4" />
                                    参照
                                </Button>
                            </div>
                            <p className="text-xs text-muted-foreground/70">例: SteamLibrary/steamapps/common/VRChat/launch.exe</p>
                        </div>

                        <div className="mt-5 grid gap-3 rounded-xl border border-white/5 bg-white/5 p-4 text-xs text-foreground/90">
                            <p className="flex items-center gap-2 font-semibold text-foreground/80">
                                <Cpu className="h-4 w-4" /> 一般的なインストール先
                            </p>
                            {installHints.map((hint) => (
                                <div key={hint.vendor} className="rounded-lg border border-white/5 bg-background/50 px-3 py-2">
                                    <span className="text-[11px] font-semibold uppercase tracking-[0.3em] text-muted-foreground/70">
                                        {hint.vendor}
                                    </span>
                                    <p className="mt-1 font-mono text-[11px] text-muted-foreground/90">{hint.path}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                        {quickLinks.map(({ label, icon: Icon, action }) => (
                            <Button
                                key={label}
                                type="button"
                                variant="outline"
                                className="group flex h-auto items-center justify-between rounded-2xl border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-foreground/90 backdrop-blur transition-all hover:translate-y-[-2px] hover:border-accent/60 hover:text-accent"
                                onClick={action}
                            >
                                <span className="flex items-center gap-3 text-left">
                                    <Icon className="h-4 w-4" />
                                    {label}
                                </span>
                                <span className="text-xs text-muted-foreground/70">Open</span>
                            </Button>
                        ))}
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-card/80 p-5 shadow-inner-card">
                        <div className="flex items-center gap-3 pb-4">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent">
                                <FolderOpen className="h-5 w-5" />
                            </div>
                            <div>
                                <h3 className="text-base font-semibold text-foreground">背景画像</h3>
                                <p className="text-xs text-muted-foreground/80">アプリの背景に表示する任意の画像を選べます</p>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">IMAGE PATH</label>
                            <div className="flex flex-col gap-2 sm:flex-row">
                                <Input
                                    name="backgroundImagePath"
                                    value={formData.backgroundImagePath}
                                    onChange={(event) =>
                                        setFormData((prev) => ({ ...prev, backgroundImagePath: event.target.value }))
                                    }
                                    placeholder="C:/Path/To/Background.jpg"
                                    className="bg-background/60"
                                    disabled={isSaving}
                                />
                                <Button
                                    type="button"
                                    onClick={handleSelectBackgroundImage}
                                    variant="outline"
                                    className="flex w-full items-center justify-center gap-2 border-white/10 bg-white/5 text-sm text-white/90 backdrop-blur hover:bg-white/10 sm:w-40"
                                    disabled={isSaving}
                                >
                                    <FolderOpen className="h-4 w-4" />
                                    参照
                                </Button>
                            </div>
                            <p className="text-xs text-muted-foreground/70">空欄にするとデフォルトの背景になります。</p>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-5 text-sm text-emerald-100">
                        <div className="flex items-start gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-200">
                                <ShieldCheck className="h-4 w-4" />
                            </div>
                            <div className="space-y-1">
                                <p className="font-semibold text-emerald-100">保存データについて</p>
                                <p className="text-xs text-emerald-100/85">このアプリは認証情報を保存しません。設定とプロファイルのみをローカルJSONに保存します。</p>
                            </div>
                        </div>
                    </div>

                    {/* 背景画像のトーン調整 */}
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                        <div className="flex items-center gap-3 pb-4">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent">
                                <Sun className="h-5 w-5" />
                            </div>
                            <div>
                                <h3 className="text-base font-semibold text-foreground">背景画像のトーン調整</h3>
                                <p className="text-xs text-muted-foreground/80">見やすさに合わせて不透明度・ぼかし・明るさを調整します</p>
                            </div>
                        </div>
                        <div className="grid gap-4 text-sm">
                            <label className="grid gap-2">
                                <span className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">Opacity (%)</span>
                                <input
                                    type="range"
                                    min={0}
                                    max={100}
                                    value={formData.backgroundImageOpacity}
                                    onChange={(e) => setFormData((p) => ({ ...p, backgroundImageOpacity: parseInt(e.target.value, 10) }))}
                                />
                            </label>
                            <label className="grid gap-2">
                                <span className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">Blur (px)</span>
                                <input
                                    type="range"
                                    min={0}
                                    max={24}
                                    value={formData.backgroundImageBlur}
                                    onChange={(e) => setFormData((p) => ({ ...p, backgroundImageBlur: parseInt(e.target.value, 10) }))}
                                />
                            </label>
                            <label className="grid gap-2">
                                <span className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">Brightness (%)</span>
                                <input
                                    type="range"
                                    min={30}
                                    max={120}
                                    value={formData.backgroundImageBrightness}
                                    onChange={(e) => setFormData((p) => ({ ...p, backgroundImageBrightness: parseInt(e.target.value, 10) }))}
                                />
                            </label>
                        </div>
                    </div>
                    <DialogFooter className="flex flex-col gap-3 sm:flex-row">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleClose}
                            className="h-11 flex-1 border-white/10 bg-transparent text-muted-foreground hover:bg-white/5"
                            disabled={isSaving}
                        >
                            キャンセル
                        </Button>
                        <Button
                            type="submit"
                            className="primary-glow-button h-11 flex-1 rounded-2xl text-base font-semibold"
                            disabled={isSaving}
                        >
                            {isSaving ? '保存中...' : '保存する'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default SettingsModal;