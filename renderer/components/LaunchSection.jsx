import React from 'react';
import { Badge } from './ui/Badge.jsx';
import { Button } from './ui/Button.jsx';
import {
    AlertCircle,
    CheckCircle,
    Gamepad2,
    Headphones,
    Monitor,
    Play,
    Settings,
    User,
    Zap,
} from 'lucide-react';

const featureTiles = [
    {
        icon: User,
        title: 'マルチプロファイル',
        description: '複数のVRChatアカウントを一元管理し、ワンクリックで切り替え。',
        highlight: 'from-emerald-500/25 via-emerald-400/10 to-transparent',
    },
    {
        icon: Gamepad2,
        title: '外部アプリ連携',
        description: 'VRChat起動と同時に外部アプリも自動で立ち上げ。',
        highlight: 'from-sky-500/25 via-sky-400/10 to-transparent',
    },
    {
        icon: Zap,
        title: 'ワンクリック起動',
        description: 'プロファイルに保存した設定で最速起動。',
        highlight: 'from-amber-500/20 via-amber-400/10 to-transparent',
    },
];

const EmptyState = ({ onCreateProfile }) => (
    <div className="space-y-10">
        <div className="relative overflow-hidden glass-panel panel-section">
            <div className="pointer-events-none absolute -top-32 -right-28 h-72 w-72 rounded-full bg-accent/30 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-12 left-12 h-64 w-64 rounded-full bg-primary/25 blur-3xl" />
            <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                <div className="max-w-xl space-y-4">
                    <span className="badge-soft">GET STARTED</span>
                    <h2 className="text-3xl font-semibold leading-tight md:text-4xl">
                        Welcome to VRCQL Dashboard
                    </h2>
                    <p className="text-base leading-relaxed text-muted-foreground/80">
                        VRChatアカウントの管理から外部アプリの連携、起動引数の設定まで。ガラスのような美しいUIで、毎日の起動をもっとスマートに。
                    </p>
                </div>
                <div className="flex w-full flex-col gap-3 md:w-auto md:items-end">
                    <Button
                        onClick={() => {
                            if (typeof onCreateProfile === 'function') {
                                onCreateProfile();
                            }
                        }}
                        size="lg"
                        className="primary-glow-button h-14 min-w-[240px] rounded-2xl text-base font-semibold shadow-glow"
                    >
                        <User className="mr-3 h-5 w-5" />
                        最初のプロファイルを作成
                    </Button>
                    <p className="text-xs text-muted-foreground/60">
                        プロファイルを作成すると、起動オプションや外部アプリ設定が保存されます。
                    </p>
                </div>
            </div>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
            {featureTiles.map(({ icon: Icon, title, description, highlight }) => (
                <div
                    key={title}
                    className="group relative overflow-hidden rounded-[1.35rem] border border-white/10 bg-white/5 p-6 backdrop-blur"
                >
                    <div
                        className={`absolute inset-0 -z-10 opacity-0 transition-all duration-500 group-hover:opacity-100 bg-gradient-to-br ${highlight}`}
                    />
                    <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-foreground">
                            <Icon className="h-6 w-6" />
                        </div>
                        <h3 className="text-lg font-semibold text-foreground">{title}</h3>
                    </div>
                    <p className="mt-4 text-sm leading-relaxed text-muted-foreground/80">{description}</p>
                </div>
            ))}
        </div>
    </div>
);

const NoProfileSelectedState = () => (
    <div className="glass-panel panel-section text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-200">
            <AlertCircle className="h-8 w-8" />
        </div>
            <h3 className="mt-5 text-2xl font-semibold">プロファイルを選択してください</h3>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground/80">
            左側のリストから起動したいプロファイルを選択すると、VRChatを即座に起動できます。
        </p>
    </div>
);

const ActionCard = ({ icon: Icon, title, description, buttonLabel, onClick, disabled, highlight, variant = 'default' }) => (
    <div className="group relative overflow-hidden rounded-[1.35rem] border border-white/10 bg-white/5 p-6 transition-all duration-300 hover:border-accent/40 hover:shadow-glow">
        <div className="relative flex h-full flex-col gap-5">
            <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-foreground/90">
                    <Icon className="h-6 w-6" />
                </div>
                <div>
                    <h3 className="text-xl font-semibold text-foreground">{title}</h3>
                    <p className="text-sm text-muted-foreground/75">{description}</p>
                </div>
            </div>
            <div className="flex-1" />
            <Button
                onClick={onClick}
                disabled={disabled}
                size="lg"
                variant={variant}
                className={`h-12 rounded-2xl text-base font-semibold transition ${
                    variant === 'default'
                        ? 'primary-glow-button text-primary-foreground shadow-glow'
                        : 'border-white/15 bg-transparent text-foreground/90 hover:bg-white/10'
                } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            >
                <Play className="mr-2 h-5 w-5" />
                {buttonLabel}
            </Button>
        </div>
    </div>
);

const InfoSection = ({ icon: Icon, title, rows }) => (
    <div className="glass-panel panel-section space-y-5">
        <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-accent">
                <Icon className="h-6 w-6" />
            </div>
            <div>
                <p className="text-xs font-semibold uppercase tracking-[0.32em] text-muted-foreground/70">Details</p>
                <h3 className="text-xl font-semibold text-foreground">{title}</h3>
            </div>
        </div>
        <div className="space-y-3">
            {rows.map(({ label, value, node }) => (
                <div
                    key={label}
                    className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3"
                >
                    <span className="text-sm text-muted-foreground/70">{label}</span>
                    {node ?? <span className="text-sm font-medium text-foreground">{value}</span>}
                </div>
            ))}
        </div>
    </div>
);

const LaunchSection = ({
    selectedProfile = null,
    profiles = [],
    launchPath = '',
    onLaunch = () => {},
    onCreateProfile = () => {},
}) => {
    const selectedProfileData = Array.isArray(profiles)
        ? profiles.find((profile) => profile?.name === selectedProfile)
        : null;
    const canLaunch = Boolean(selectedProfile && launchPath);

    if (!Array.isArray(profiles) || profiles.length === 0) {
        return <EmptyState onCreateProfile={onCreateProfile} />;
    }

    if (!selectedProfile) {
        return <NoProfileSelectedState />;
    }

    return (
        <div className="space-y-8">
            <div className="glass-panel panel-section space-y-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-center gap-4">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/20 text-accent">
                            <Headphones className="h-7 w-7" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-3xl font-semibold">VRChat を起動</h2>
                                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground/70">
                                    Quick Launch
                                </span>
                            </div>
                            <p className="mt-2 text-sm text-muted-foreground/80">
                                プロファイル: <span className="font-semibold text-foreground">{selectedProfile}</span>
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center">
                        <Badge
                            className={`rounded-full border-none px-4 py-1 text-xs font-semibold tracking-wide ${
                                canLaunch
                                    ? 'bg-emerald-500/20 text-emerald-100'
                                    : 'bg-amber-500/20 text-amber-100'
                            }`}
                        >
                            {canLaunch ? '準備完了' : '設定不足'}
                        </Badge>
                    </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                    <ActionCard
                        icon={Monitor}
                        title="Desktop Mode"
                        description="PCモードでVRChatを起動します"
                        buttonLabel="Desktop で起動"
                        onClick={() => onLaunch(false)}
                        disabled={!canLaunch}
                        highlight="from-sky-400/25 via-sky-500/15 to-transparent"
                        variant="outline"
                    />
                    <ActionCard
                        icon={Headphones}
                        title="VR Mode"
                        description="VRヘッドセットに最適化されたモードで起動します"
                        buttonLabel="VR で起動"
                        onClick={() => onLaunch(true)}
                        disabled={!canLaunch}
                        highlight="from-violet-500/25 via-purple-500/10 to-transparent"
                    />
                </div>

                {!launchPath && (
                    <div className="flex items-start gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-sm text-amber-100">
                        <AlertCircle className="h-5 w-5 shrink-0 text-amber-200" />
                        <p className="leading-relaxed">
                            VRChatのパスがまだ設定されていません。設定タブで <span className="font-semibold text-foreground">launch.exe</span> の場所を指定してください。
                        </p>
                    </div>
                )}
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
                <InfoSection
                    icon={User}
                    title="プロファイル情報"
                    rows={[
                        { label: '名前', value: selectedProfile },
                        // 認証状態の概念は廃止
                        {
                            label: '外部アプリ',
                            value: `${selectedProfileData?.apps?.length ?? 0} 個`,
                        },
                    ]}
                />

                <InfoSection
                    icon={Settings}
                    title="システム状態"
                    rows={[
                        {
                            label: 'Launcher パス',
                            node: (
                                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                                    {launchPath ? (
                                        <CheckCircle className="h-4 w-4 text-emerald-400" />
                                    ) : (
                                        <AlertCircle className="h-4 w-4 text-amber-300" />
                                    )}
                                    <span>{launchPath ? '設定済み' : '未設定'}</span>
                                </div>
                            ),
                        },
                        {
                            label: '起動準備',
                            node: (
                                <Badge
                                    className={`rounded-full border-none px-3 py-0.5 text-xs font-semibold ${
                                        canLaunch
                                            ? 'bg-emerald-500/20 text-emerald-100'
                                            : 'bg-amber-500/20 text-amber-100'
                                    }`}
                                >
                                    {canLaunch ? 'Ready' : 'Not Ready'}
                                </Badge>
                            ),
                        },
                    ]}
                />
            </div>
        </div>
    );
};

export default LaunchSection;