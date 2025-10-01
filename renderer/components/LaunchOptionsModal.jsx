import React, { useCallback, useEffect, useState } from 'react';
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
import {
    Settings2,
    Bug,
    Gauge,
    Monitor,
    Video,
    Waves,
    SlidersHorizontal,
    TerminalSquare,
    Sparkles,
    Info,
} from 'lucide-react';

const defaultOptions = {
    vr: false,
    fps: 0,
    enableDebugGui: false,
    enableSdkLogLevels: false,
    enableUdonDebugLogging: false,
    skipRegistryInstall: false,
    midi: '',
    watchWorlds: false,
    watchAvatars: false,
    ignoreTrackers: '',
    disableHwVideoDecoding: false,
    enableHwVideoDecoding: false,
    disableAmdStutterWorkaround: false,
    osc: {
        inPort: 0,
        outIP: '',
        outPort: 0,
    },
    affinity: '',
    processPriority: 0,
    mainThreadPriority: 0,
    enforceWorldServerChecks: false,
    screenWidth: 0,
    screenHeight: 0,
    screenFullscreen: false,
    monitor: 0,
    customArgs: '',
};

const LaunchOptionsModal = ({
    profileName,
    onClose,
    onSave,
    onNotify,
    isGlobal = false,
    open,
    onOpenChange,
}) => {
    const [options, setOptions] = useState(defaultOptions);
    const [isSaving, setIsSaving] = useState(false);
    const [activeTab, setActiveTab] = useState('basic');
    const [globalOptions, setGlobalOptions] = useState({});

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
        (next) => {
            if (!next) {
                handleClose();
            } else if (typeof onOpenChange === 'function') {
                onOpenChange(next);
            }
        },
        [handleClose, onOpenChange]
    );

    const loadLaunchOptions = useCallback(async () => {
        try {
            if (isGlobal) {
                const saved = await window.electronAPI.profiles.getGlobalLaunchOptions();
                if (saved) {
                    setOptions((prev) => ({ ...prev, ...saved }));
                }
            } else {
                const [profileOptions, globalDefaults] = await Promise.all([
                    window.electronAPI.profiles.getLaunchOptions(profileName),
                    window.electronAPI.profiles.getGlobalLaunchOptions(),
                ]);

                setGlobalOptions(globalDefaults || {});
                if (profileOptions) {
                    setOptions((prev) => ({ ...prev, ...profileOptions }));
                }
            }
        } catch (error) {
            console.error('起動オプション読み込みエラー:', error);
            onNotify?.('起動オプションの読み込みに失敗しました', 'error');
        }
    }, [isGlobal, onNotify, profileName]);

    useEffect(() => {
        if (effectiveOpen) {
            setOptions(defaultOptions);
            loadLaunchOptions();
        }
    }, [effectiveOpen, loadLaunchOptions]);

    const handleChange = (path, value) => {
        if (path.includes('.')) {
            const [parent, child] = path.split('.');
            setOptions((prev) => ({
                ...prev,
                [parent]: {
                    ...prev[parent],
                    [child]: value,
                },
            }));
            return;
        }

        setOptions((prev) => ({
            ...prev,
            [path]: value,
        }));
    };

    const getGlobalValue = (path) => {
        if (isGlobal) return undefined;
        if (path.includes('.')) {
            const [parent, child] = path.split('.');
            return globalOptions[parent]?.[child];
        }
        return globalOptions[path];
    };

    const isInheritedFromGlobal = (path) => {
        if (isGlobal) return false;

        const [top, nested] = path.split('.');
        const currentValue = nested ? options[top]?.[nested] : options[path];
        const globalValue = getGlobalValue(path);

        return (
            (currentValue === undefined ||
                currentValue === null ||
                currentValue === '' ||
                currentValue === 0 ||
                currentValue === false) &&
            globalValue !== undefined &&
            globalValue !== null
        );
    };

    const formatGlobalValue = (value) => {
        if (typeof value === 'boolean') {
            return value ? '有効' : '無効';
        }
        if (value === '' || value === null || value === undefined) {
            return '未設定';
        }
        return value;
    };

    const SaveButtonLabel = isSaving ? '保存中…' : '保存';

    const handleSubmit = async (event) => {
        event.preventDefault();

        try {
            setIsSaving(true);
            if (isGlobal) {
                await onSave(options);
            } else {
                await onSave(profileName, options);
            }
            handleClose();
        } catch (error) {
            console.error('起動オプション保存エラー:', error);
            onNotify?.(error.message || '起動オプションの保存に失敗しました', 'error');
        } finally {
            setIsSaving(false);
        }
    };

    const TabButton = ({ id, label, icon: Icon }) => (
        <button
            type="button"
            onClick={() => setActiveTab(id)}
            className={`group flex min-w-[120px] items-center gap-2 rounded-2xl border px-4 py-2 text-sm transition-all md:min-w-[140px] ${
                activeTab === id
                    ? 'border-accent/60 bg-accent/15 text-accent'
                    : 'border-transparent bg-white/5 text-muted-foreground hover:border-white/10 hover:text-foreground'
            }`}
        >
            <Icon className={`h-4 w-4 ${activeTab === id ? 'text-accent' : 'text-muted-foreground/70'}`} />
            <span className="font-medium tracking-wide">{label}</span>
        </button>
    );

    const FieldLabel = ({ label, path }) => {
        const inherited = isInheritedFromGlobal(path);
        const globalValue = getGlobalValue(path);

        return (
            <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-[0.32em] text-muted-foreground">
                    {label}
                </span>
                {inherited && (
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                        継承: {formatGlobalValue(globalValue)}
                    </span>
                )}
            </div>
        );
    };

    const ToggleField = ({ label, description, path, value, onChange }) => (
        <label className="flex items-start justify-between gap-4 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-foreground/90">
            <div className="flex flex-col gap-1">
                <FieldLabel label={label} path={path} />
                {description && <span className="text-xs text-muted-foreground/70">{description}</span>}
            </div>
            <input
                type="checkbox"
                checked={value}
                onChange={(event) => onChange(event.target.checked)}
                className="mt-1 h-5 w-5 shrink-0 rounded border border-white/20 bg-background text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            />
        </label>
    );

    const RadioGroup = ({ value, onChange, options, name }) => (
        <div className="grid gap-2">
            {options.map((option) => (
                <label
                    key={option.value}
                    className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-sm transition ${
                        value === option.value
                            ? 'border-accent/50 bg-accent/15 text-accent'
                            : 'border-white/5 bg-white/5 text-foreground/80 hover:border-accent/30'
                    }`}
                >
                    <span className="font-medium">{option.label}</span>
                    <input
                        type="radio"
                        name={name}
                        checked={value === option.value}
                        onChange={() => onChange(option.value)}
                        className="h-4 w-4 text-accent focus:ring-accent"
                    />
                </label>
            ))}
        </div>
    );

    const renderBasicTab = () => (
        <div className="grid gap-5">
            <ToggleField
                label="VR モードで起動 (--vr)"
                description="チェックを外すとデスクトップモードで起動します"
                path="vr"
                value={options.vr}
                onChange={(checked) => handleChange('vr', checked)}
            />

            {/* Profile index option removed: launcher enforces profile via selection */}

            <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                <FieldLabel label="FPS LIMIT (--fps)" path="fps" />
                <Input
                    type="number"
                    min={0}
                    max={300}
                    value={options.fps}
                    onChange={(event) => handleChange('fps', parseInt(event.target.value, 10) || 0)}
                    placeholder="デスクトップ 90 / VR はヘッドセット依存"
                    className="bg-background/60"
                />
                <p className="text-xs text-muted-foreground/70">0の場合はデフォルト値を使用します。</p>
            </div>
        </div>
    );

    const renderDebugTab = () => (
        <div className="grid gap-4">
            <ToggleField
                label="デバッグ GUI を有効 (--enable-debug-gui)"
                description="デバッグメニューのキーバインドを有効にします"
                path="enableDebugGui"
                value={options.enableDebugGui}
                onChange={(checked) => handleChange('enableDebugGui', checked)}
            />
            <ToggleField
                label="SDK 詳細ログ (--enable-sdk-log-levels)"
                description="⚠️ ログが大量になりパフォーマンスに影響する可能性があります"
                path="enableSdkLogLevels"
                value={options.enableSdkLogLevels}
                onChange={(checked) => handleChange('enableSdkLogLevels', checked)}
            />
            <ToggleField
                label="Udon デバッグログ (--enable-udon-debug-logging)"
                description="⚠️ Udonワールドでログが急増する場合があります"
                path="enableUdonDebugLogging"
                value={options.enableUdonDebugLogging}
                onChange={(checked) => handleChange('enableUdonDebugLogging', checked)}
            />
        </div>
    );

    const renderPerformanceTab = () => (
        <div className="grid gap-4">
            <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                <FieldLabel label="CPU AFFINITY (--affinity)" path="affinity" />
                <Input
                    value={options.affinity}
                    onChange={(event) => handleChange('affinity', event.target.value)}
                    placeholder="例: FFFF (先頭16スレッド)"
                    className="bg-background/60"
                />
                <p className="text-xs text-muted-foreground/70">⚠️ 上級者向け機能。AMDマルチCCX環境が対象です。</p>
            </div>

            <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                <FieldLabel label="PROCESS PRIORITY (--process-priority)" path="processPriority" />
                <select
                    className="rounded-xl border border-white/10 bg-background/60 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    value={options.processPriority}
                    onChange={(event) => handleChange('processPriority', parseInt(event.target.value, 10))}
                >
                    <option value="0">通常 (デフォルト)</option>
                    <option value="-2">アイドル</option>
                    <option value="-1">通常以下</option>
                    <option value="1">通常以上</option>
                    <option value="2">高</option>
                </select>
                <p className="text-xs text-muted-foreground/70">⚠️ 過度な優先度はシステムを不安定にする場合があります。</p>
            </div>

            <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                <FieldLabel label="MAIN THREAD PRIORITY (--main-thread-priority)" path="mainThreadPriority" />
                <select
                    className="rounded-xl border border-white/10 bg-background/60 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    value={options.mainThreadPriority}
                    onChange={(event) => handleChange('mainThreadPriority', parseInt(event.target.value, 10))}
                >
                    <option value="0">通常 (デフォルト)</option>
                    <option value="-2">最低</option>
                    <option value="-1">通常以下</option>
                    <option value="1">通常以上</option>
                    <option value="2">最高</option>
                </select>
            </div>

            <ToggleField
                label="ワールドサーバーチェックを強制 (--enforce-world-server-checks)"
                path="enforceWorldServerChecks"
                value={options.enforceWorldServerChecks}
                onChange={(checked) => handleChange('enforceWorldServerChecks', checked)}
            />
        </div>
    );

    const renderVideoTab = () => (
        <div className="grid gap-4">
            <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                <FieldLabel label="ハードウェアビデオデコード" path="enableHwVideoDecoding" />
                <RadioGroup
                    name="hwVideoDecoding"
                    value={
                        options.enableHwVideoDecoding
                            ? 'enable'
                            : options.disableHwVideoDecoding
                            ? 'disable'
                            : 'default'
                    }
                    onChange={(mode) => {
                        if (mode === 'enable') {
                            handleChange('enableHwVideoDecoding', true);
                            handleChange('disableHwVideoDecoding', false);
                        } else if (mode === 'disable') {
                            handleChange('enableHwVideoDecoding', false);
                            handleChange('disableHwVideoDecoding', true);
                        } else {
                            handleChange('enableHwVideoDecoding', false);
                            handleChange('disableHwVideoDecoding', false);
                        }
                    }}
                    options={[
                        { value: 'default', label: 'デフォルト動作' },
                        { value: 'enable', label: '常に有効' },
                        { value: 'disable', label: '常に無効' },
                    ]}
                />
                <p className="text-xs text-muted-foreground/70">AMD環境ではデフォルトで無効。それ以外では有効です。</p>
            </div>

            <ToggleField
                label="AMD スタッター対策を無効 (--disable-amd-stutter-workaround)"
                description="AMD GPU 以外では効果なし。通常は無効化しないでください。"
                path="disableAmdStutterWorkaround"
                value={options.disableAmdStutterWorkaround}
                onChange={(checked) => handleChange('disableAmdStutterWorkaround', checked)}
            />
        </div>
    );

    const renderScreenTab = () => (
        <div className="grid gap-4">
            <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                <FieldLabel label="RESOLUTION (--screen-width / --screen-height)" path="screenWidth" />
                <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                        type="number"
                        min={0}
                        value={options.screenWidth}
                        onChange={(event) => handleChange('screenWidth', parseInt(event.target.value, 10) || 0)}
                        placeholder="1920"
                        className="bg-background/60"
                    />
                    <Input
                        type="number"
                        min={0}
                        value={options.screenHeight}
                        onChange={(event) => handleChange('screenHeight', parseInt(event.target.value, 10) || 0)}
                        placeholder="1080"
                        className="bg-background/60"
                    />
                </div>
                <p className="text-xs text-muted-foreground/70">0の場合はシステムのデフォルト解像度を使用します。</p>
            </div>

            <ToggleField
                label="フルスクリーンで起動 (--screen-fullscreen)"
                path="screenFullscreen"
                value={options.screenFullscreen}
                onChange={(checked) => handleChange('screenFullscreen', checked)}
            />

            <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                <FieldLabel label="MONITOR (--monitor)" path="monitor" />
                <Input
                    type="number"
                    min={0}
                    max={10}
                    value={options.monitor}
                    onChange={(event) => handleChange('monitor', parseInt(event.target.value, 10) || 0)}
                    placeholder="0 (プライマリ)"
                    className="bg-background/60"
                />
                <p className="text-xs text-muted-foreground/70">0はプライマリモニター。1以上で特定モニターを指定します。</p>
            </div>
        </div>
    );

    const renderOscTab = () => (
        <div className="grid gap-4">
            <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                <FieldLabel label="OSC INPUT PORT" path="osc.inPort" />
                <Input
                    type="number"
                    min={0}
                    max={65535}
                    value={options.osc.inPort}
                    onChange={(event) => handleChange('osc.inPort', parseInt(event.target.value, 10) || 0)}
                    placeholder="9000"
                    className="bg-background/60"
                />
            </div>
            <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                <FieldLabel label="OSC OUTPUT IP" path="osc.outIP" />
                <Input
                    value={options.osc.outIP}
                    onChange={(event) => handleChange('osc.outIP', event.target.value)}
                    placeholder="127.0.0.1"
                    className="bg-background/60"
                />
            </div>
            <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                <FieldLabel label="OSC OUTPUT PORT" path="osc.outPort" />
                <Input
                    type="number"
                    min={0}
                    max={65535}
                    value={options.osc.outPort}
                    onChange={(event) => handleChange('osc.outPort', parseInt(event.target.value, 10) || 0)}
                    placeholder="9001"
                    className="bg-background/60"
                />
                <p className="text-xs text-muted-foreground/70">
                    フォーマット: --osc=入力ポート:出力IP:出力ポート
                </p>
            </div>
        </div>
    );

    const renderAdvancedTab = () => (
        <div className="grid gap-4">
            <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                <FieldLabel label="MIDI DEVICE (--midi)" path="midi" />
                <Input
                    value={options.midi}
                    onChange={(event) => handleChange('midi', event.target.value)}
                    placeholder="デバイス名の一部"
                    className="bg-background/60"
                />
            </div>

            <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                <FieldLabel label="IGNORE TRACKERS (--ignore-trackers)" path="ignoreTrackers" />
                <Input
                    value={options.ignoreTrackers}
                    onChange={(event) => handleChange('ignoreTrackers', event.target.value)}
                    placeholder="シリアル番号をカンマ区切りで指定"
                    className="bg-background/60"
                />
            </div>

            <ToggleField
                label="レジストリインストールをスキップ (--skip-registry-install)"
                path="skipRegistryInstall"
                value={options.skipRegistryInstall}
                onChange={(checked) => handleChange('skipRegistryInstall', checked)}
            />
            <ToggleField
                label="ワールド監視 (--watch-worlds)"
                path="watchWorlds"
                value={options.watchWorlds}
                onChange={(checked) => handleChange('watchWorlds', checked)}
            />
            <ToggleField
                label="アバター監視 (--watch-avatars)"
                path="watchAvatars"
                value={options.watchAvatars}
                onChange={(checked) => handleChange('watchAvatars', checked)}
            />
        </div>
    );

    const renderCustomTab = () => (
        <div className="grid gap-4">
            <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                <FieldLabel label="追加の起動引数" path="customArgs" />
                <textarea
                    value={options.customArgs}
                    onChange={(event) => handleChange('customArgs', event.target.value)}
                    placeholder="--custom-option value --another-option"
                    className="min-h-[120px] rounded-xl border border-white/10 bg-background/60 px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                />
                <p className="text-xs text-muted-foreground/70">スペース区切りで複数の引数を指定できます。</p>
            </div>

            <div className="rounded-2xl border border-amber-400/25 bg-amber-400/10 p-4 text-xs text-amber-100">
                <div className="flex items-start gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400/25 text-amber-100/90">
                        <Info className="h-4 w-4" />
                    </div>
                    <p>
                        カスタム引数は他の設定と競合する可能性があります。公式ドキュメントを確認してから使用してください。
                    </p>
                </div>
            </div>
        </div>
    );

    const tabs = [
        { id: 'basic', label: '基本', icon: Settings2, content: renderBasicTab },
        { id: 'debug', label: 'デバッグ', icon: Bug, content: renderDebugTab },
        { id: 'performance', label: 'パフォーマンス', icon: Gauge, content: renderPerformanceTab },
        { id: 'video', label: 'ビデオ', icon: Video, content: renderVideoTab },
        { id: 'screen', label: '画面', icon: Monitor, content: renderScreenTab },
        { id: 'osc', label: 'OSC', icon: Waves, content: renderOscTab },
        { id: 'advanced', label: '高度', icon: SlidersHorizontal, content: renderAdvancedTab },
        { id: 'custom', label: 'カスタム', icon: TerminalSquare, content: renderCustomTab },
    ];

    return (
        <Dialog open={effectiveOpen} onOpenChange={handleDialogChange}>
            <DialogContent className="max-w-5xl space-y-6 bg-background">
                <DialogHeader className="space-y-3">
                    <Badge className="w-fit bg-accent/25 text-accent">
                        {isGlobal ? 'GLOBAL DEFAULTS' : 'PROFILE OVERRIDE'}
                    </Badge>
                    <DialogTitle className="flex items-center gap-3 text-2xl font-semibold text-foreground">
                        <Sparkles className="h-6 w-6 text-accent" />
                        VRChat 起動オプション
                    </DialogTitle>
                    <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
                        {isGlobal
                            ? 'すべてのプロファイルで共有されるデフォルトの起動設定を管理します。'
                            : `プロファイル「${profileName}」の起動オプションを調整します。値を空欄にするとグローバル設定が継承されます。`}
                    </DialogDescription>
                </DialogHeader>

                <div className="flex gap-2 overflow-x-auto rounded-2xl border border-white/10 bg-white/5 p-2">
                    {tabs.map((tab) => (
                        <TabButton key={tab.id} {...tab} />
                    ))}
                </div>

                <form className="space-y-6" onSubmit={handleSubmit}>
                    <div className="max-h-[420px] overflow-y-auto pr-1">
                        {tabs.find((tab) => tab.id === activeTab)?.content()}
                    </div>

                    <DialogFooter className="flex flex-col gap-3 sm:flex-row">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleClose}
                            className="h-11 flex-1 rounded-2xl border-white/10 bg-transparent text-muted-foreground hover:bg-white/5"
                            disabled={isSaving}
                        >
                            キャンセル
                        </Button>
                        <Button
                            type="submit"
                            className="primary-glow-button h-11 flex-1 rounded-2xl text-base font-semibold"
                            disabled={isSaving}
                        >
                            {SaveButtonLabel}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default LaunchOptionsModal;