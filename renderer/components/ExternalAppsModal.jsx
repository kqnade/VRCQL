import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { Badge } from './ui/Badge.jsx';
import { Laptop, Plus, Trash2, Rocket, FolderOpen, ListChecks } from 'lucide-react';

const ExternalAppsModal = ({ profileName, onNotify, open, onOpenChange, onClose }) => {
    const [apps, setApps] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [showAddForm, setShowAddForm] = useState(false);
    const [formData, setFormData] = useState({ name: '', path: '', args: '' });

    const effectiveOpen = open ?? true;

    const handleClose = useCallback(() => {
        if (typeof onOpenChange === 'function') {
            onOpenChange(false);
        }
        if (typeof onClose === 'function') {
            onClose();
        }
    }, [onClose, onOpenChange]);

    const loadApps = useCallback(async () => {
        try {
            setIsLoading(true);
            const results = await window.electronAPI.externalApps.getForProfile(profileName);
            setApps(results || []);
        } catch (error) {
            console.error('外部アプリ一覧取得エラー:', error);
            onNotify('外部アプリ一覧の取得に失敗しました', 'error');
        } finally {
            setIsLoading(false);
        }
    }, [profileName, onNotify]);

    useEffect(() => {
        if (effectiveOpen) {
            loadApps();
        }
    }, [effectiveOpen, loadApps]);

    const resetForm = useCallback(() => {
        setFormData({ name: '', path: '', args: '' });
        setShowAddForm(false);
    }, []);

    const handleSelectFile = async () => {
        try {
            const filePath = await window.electronAPI.system.selectFile({
                title: '実行ファイルを選択',
                filters: [
                    { name: '実行ファイル', extensions: ['exe'] },
                    { name: 'すべてのファイル', extensions: ['*'] },
                ],
            });

            if (filePath) {
                setFormData((prev) => ({ ...prev, path: filePath }));
                if (!formData.name.trim()) {
                    const fileName = filePath.split(/[/\\]/).pop().replace(/\.exe$/i, '');
                    setFormData((prev) => ({ ...prev, name: fileName }));
                }
            }
        } catch (error) {
            console.error('ファイル選択エラー:', error);
            onNotify('ファイル選択に失敗しました', 'error');
        }
    };

    const handleAddApp = async (event) => {
        event.preventDefault();

        if (!formData.name.trim() || !formData.path.trim()) {
            onNotify('アプリ名とパスは必須です', 'error');
            return;
        }

        try {
            const payload = {
                name: formData.name.trim(),
                path: formData.path.trim(),
                args: formData.args.trim() ? formData.args.trim().split(/\s+/) : [],
            };

            await window.electronAPI.externalApps.add(profileName, payload);
            await loadApps();
            resetForm();
            onNotify(`"${payload.name}" を追加しました`, 'success');
        } catch (error) {
            console.error('外部アプリ追加エラー:', error);
            onNotify(error.message || '外部アプリの追加に失敗しました', 'error');
        }
    };

    const handleRemoveApp = async (appName) => {
        if (!window.confirm(`"${appName}" を削除しますか？`)) return;

        try {
            await window.electronAPI.externalApps.remove(profileName, appName);
            await loadApps();
            onNotify(`"${appName}" を削除しました`, 'success');
        } catch (error) {
            console.error('外部アプリ削除エラー:', error);
            onNotify('外部アプリの削除に失敗しました', 'error');
        }
    };

    const emptyState = useMemo(
        () => (
            <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-white/10 bg-background/40 px-6 py-16 text-center text-sm text-muted-foreground">
                <Rocket className="h-10 w-10 text-muted-foreground/60" />
                <div>
                    <p className="font-semibold text-foreground/80">外部アプリが登録されていません</p>
                    <p className="mt-1 text-xs text-muted-foreground/80">“+ 追加”ボタンから自動起動するアプリを登録できます</p>
                </div>
                <Button variant="outline" className="border-white/10 bg-white/5" onClick={() => setShowAddForm(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    新しいアプリを登録
                </Button>
            </div>
        ),
        []
    );

    return (
        <Dialog open={effectiveOpen} onOpenChange={(next) => (!next ? handleClose() : onOpenChange?.(next))}>
            <DialogContent className="max-w-3xl space-y-6 bg-background">
                <DialogHeader className="space-y-3">
                    <Badge className="w-fit bg-accent/25 text-accent">EXTERNAL APPS</Badge>
                    <DialogTitle className="flex items-center gap-3 text-2xl font-semibold">
                        <Laptop className="h-6 w-6 text-accent" />
                        外部アプリケーション管理
                    </DialogTitle>
                    <DialogDescription className="text-sm text-muted-foreground">
                        プロファイル「{profileName}」でVRChatと同時に起動するアプリを登録できます。引数設定や並び替えで最適な体験を構築しましょう。
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-6">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 text-sm text-muted-foreground/80">
                            <ListChecks className="h-4 w-4" />
                            登録済みアプリケーション <span className="rounded-full bg-white/10 px-3 py-0.5 text-xs text-muted-foreground">{apps.length}</span>
                        </div>
                        <Button
                            variant={showAddForm ? 'secondary' : 'outline'}
                            onClick={() => setShowAddForm((prev) => !prev)}
                            className={`rounded-xl border-white/10 ${showAddForm ? 'bg-white/10 text-foreground' : 'bg-white/5 text-muted-foreground hover:text-foreground'}`}
                        >
                            <Plus className="mr-2 h-4 w-4" />
                            {showAddForm ? '入力フォームを閉じる' : '新しいアプリを追加'}
                        </Button>
                    </div>

                    <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
                        {isLoading ? (
                            <div className="flex items-center justify-center gap-3 rounded-2xl border border-white/10 bg-white/5 py-10 text-sm text-muted-foreground">
                                <span className="h-5 w-5 animate-spin rounded-full border-2 border-accent/30 border-t-accent"></span>
                                読み込み中...
                            </div>
                        ) : apps.length === 0 ? (
                            emptyState
                        ) : (
                            apps.map((app) => (
                                <div
                                    key={app.name}
                                    className="group flex items-start justify-between gap-4 rounded-2xl border border-white/10 bg-card/80 p-5 shadow-inner-card transition-all hover:border-accent/40"
                                >
                                    <div className="flex flex-col gap-2">
                                        <div className="flex items-center gap-2">
                                            <span className="rounded-lg bg-accent/15 px-2 py-1 text-xs font-medium uppercase tracking-[0.2em] text-accent">
                                                APP
                                            </span>
                                            <span className="text-base font-semibold text-foreground/90">{app.name}</span>
                                        </div>
                                        <p className="font-mono text-xs text-muted-foreground/80 break-all">{app.path}</p>
                                        {app.args && app.args.length > 0 && (
                                            <p className="text-xs text-muted-foreground/70">引数: {app.args.join(' ')}</p>
                                        )}
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="rounded-xl border border-transparent bg-white/5 text-red-300 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-200"
                                        onClick={() => handleRemoveApp(app.name)}
                                    >
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        削除
                                    </Button>
                                </div>
                            ))
                        )}
                    </div>

                    {showAddForm && (
                        <form
                            onSubmit={handleAddApp}
                            className="space-y-4 rounded-2xl border border-accent/30 bg-accent/10 p-6 text-sm text-foreground/90"
                        >
                            <h3 className="text-base font-semibold text-foreground/90">新しいアプリを追加</h3>

                            <div className="grid gap-2">
                                <label className="text-xs font-semibold uppercase tracking-[0.32em] text-muted-foreground">
                                    アプリケーション名
                                </label>
                                <Input
                                    value={formData.name}
                                    onChange={(event) => setFormData((prev) => ({ ...prev, name: event.target.value }))}
                                    placeholder="例: VRCX"
                                />
                            </div>

                            <div className="grid gap-2">
                                <label className="text-xs font-semibold uppercase tracking-[0.32em] text-muted-foreground">
                                    実行ファイルパス
                                </label>
                                <div className="flex flex-col gap-2 sm:flex-row">
                                    <Input
                                        value={formData.path}
                                        onChange={(event) => setFormData((prev) => ({ ...prev, path: event.target.value }))}
                                        placeholder="C:/Path/To/App.exe"
                                        className="bg-background/60"
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={handleSelectFile}
                                        className="flex w-full items-center justify-center gap-2 border-white/20 bg-white/10 sm:w-40"
                                    >
                                        <FolderOpen className="h-4 w-4" />
                                        選択
                                    </Button>
                                </div>
                            </div>

                            <div className="grid gap-2">
                                <label className="text-xs font-semibold uppercase tracking-[0.32em] text-muted-foreground">
                                    起動引数 (任意)
                                </label>
                                <Input
                                    value={formData.args}
                                    onChange={(event) => setFormData((prev) => ({ ...prev, args: event.target.value }))}
                                    placeholder="--arg1 value1 --arg2"
                                />
                                <p className="text-xs text-muted-foreground/70">スペース区切りで複数の引数を指定できます。</p>
                            </div>

                            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-end">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={resetForm}
                                    className="h-10 rounded-xl bg-white/10 text-muted-foreground hover:text-foreground"
                                >
                                    キャンセル
                                </Button>
                                <Button
                                    type="submit"
                                    className="primary-glow-button h-10 rounded-xl"
                                    disabled={!formData.name.trim() || !formData.path.trim()}
                                >
                                    追加する
                                </Button>
                            </div>
                        </form>
                    )}
                </div>

                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={handleClose}
                        className="h-11 w-full rounded-xl border-white/10 bg-transparent text-muted-foreground hover:bg-white/5"
                    >
                        閉じる
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default ExternalAppsModal;