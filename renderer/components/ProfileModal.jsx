import React, { useCallback, useState } from 'react';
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
import { Eye, EyeOff, UserPlus, Shield, UserCircle2 } from 'lucide-react';

const ProfileModal = ({ open, onOpenChange, onSave, onClose }) => {
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        args: '',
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

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!formData.name.trim()) {
            window.alert('プロファイル名は必須です');
            return;
        }

        try {
            setIsSaving(true);
            await onSave(formData);
            handleClose();
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Dialog open={effectiveOpen} onOpenChange={(next) => (!next ? handleClose() : onOpenChange?.(next))}>
            <DialogContent className="max-w-lg space-y-6 bg-background">
                <DialogHeader className="space-y-2">
                    <Badge className="w-fit bg-accent/25 text-accent">NEW PROFILE</Badge>
                    <DialogTitle className="flex items-center gap-3 text-2xl font-semibold">
                        <UserPlus className="h-6 w-6 text-accent" />
                        プロファイルを作成
                    </DialogTitle>
                    <DialogDescription className="text-sm text-muted-foreground">
                        認証情報は保存せず、起動時の切り替え情報のみを管理します。
                        プロファイル名はランチャー内で識別に使用されます。
                    </DialogDescription>
                </DialogHeader>

                <form className="space-y-6" onSubmit={handleSubmit}>
                    <div className="grid gap-4">
                        <div className="grid gap-2">
                            <label className="text-xs font-semibold uppercase tracking-[0.32em] text-muted-foreground">
                                PROFILE NAME
                            </label>
                            <Input
                                name="name"
                                value={formData.name}
                                onChange={(event) => setFormData((prev) => ({ ...prev, name: event.target.value }))}
                                placeholder="例: メインアカウント"
                                autoFocus
                                disabled={isSaving}
                            />
                            <p className="text-xs text-muted-foreground/70">ランチャー内で表示される識別名です。</p>
                        </div>

                        <div className="grid gap-2">
                            <label className="text-xs font-semibold uppercase tracking-[0.32em] text-muted-foreground">
                                DESCRIPTION (OPTIONAL)
                            </label>
                            <Input
                                name="description"
                                value={formData.description}
                                onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                                placeholder="メモやユーザー名など（任意）"
                                disabled={isSaving}
                            />
                        </div>

                        <div className="grid gap-2">
                            <label className="text-xs font-semibold uppercase tracking-[0.32em] text-muted-foreground">
                                EXTRA ARGS (OPTIONAL)
                            </label>
                            <Input
                                name="args"
                                value={formData.args}
                                onChange={(e) => setFormData((prev) => ({ ...prev, args: e.target.value }))}
                                placeholder="例: --some-flag --another-flag"
                                disabled={isSaving}
                            />
                            <p className="text-xs text-muted-foreground/70">スペース区切りで追加引数を指定できます。</p>
                        </div>
                    </div>
                    {/* 認証情報は扱わないため注意書きは削除 */}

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
                            disabled={isSaving || !formData.name.trim()}
                        >
                            {isSaving ? '作成中...' : 'プロファイルを作成'}
                        </Button>
                    </DialogFooter>
                </form>

                <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-xs text-muted-foreground/80">
                    <div className="flex items-center gap-3">
                        <UserCircle2 className="h-4 w-4 text-muted-foreground/60" />
                        <span>
                            プロファイル作成後は外部アプリ連携や起動オプションを個別に設定できます。
                        </span>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default ProfileModal;