import React from 'react';
import { Badge } from './ui/Badge.jsx';
import { Button } from './ui/Button.jsx';
import { CheckCircle2, Gamepad2, Plus, Settings, Trash2, User } from 'lucide-react';

const EmptyProfiles = ({ onAddProfile }) => (
    <div className="glass-panel panel-section text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-accent/20 text-accent">
            <User className="h-10 w-10" />
        </div>
    <h3 className="mt-5 text-xl font-semibold">プロファイルがまだありません</h3>
        <p className="mt-3 text-sm text-muted-foreground/80">
            アカウントの起動設定や外部アプリ連携を保存するには、まずプロファイルを作成しましょう。
        </p>
        <Button
            onClick={onAddProfile}
            size="lg"
            className="primary-glow-button mt-6 h-11 rounded-2xl px-6 text-sm font-semibold"
        >
            <Plus className="mr-2 h-4 w-4" />
            最初のプロファイルを作成
        </Button>
    </div>
);

const ProfileRow = ({ profile, isSelected, onSelect, onManageApps, onManageLaunchOptions, onDelete }) => (
    <div
        role="button"
        tabIndex={0}
        aria-selected={isSelected}
        className={`group relative overflow-hidden rounded-2xl border px-4 py-4 transition-all duration-300 outline-none 
            before:absolute before:inset-y-0 before:left-0 before:w-1 before:rounded-r before:bg-accent before:transition-opacity before:duration-300
            ${isSelected
                ? 'border-accent/50 bg-white/8 shadow-glow ring-1 ring-accent/40 before:opacity-100'
                : 'border-white/10 bg-white/5 hover:border-accent/25 hover:bg-white/8 before:opacity-0 group-hover:before:opacity-60'}
            focus-visible:ring-2 focus-visible:ring-accent/50`}
        onClick={() => onSelect(profile.name)}
        onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect(profile.name);
            }
        }}
    >
        <div className="flex items-start gap-3">
            <div className="flex items-start gap-3">
                <div className={`mt-1 flex h-9 w-9 items-center justify-center rounded-2xl ${
                    isSelected ? 'bg-accent/25 text-accent' : 'bg-white/10 text-muted-foreground'
                }`}>
                    {isSelected ? <CheckCircle2 className="h-4 w-4" /> : <User className="h-4 w-4" />}
                </div>
                <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className={`text-sm font-semibold ${isSelected ? 'text-foreground' : 'text-foreground'}`}>{profile.name}</h3>
                        <div className="ml-0.5 flex items-center gap-1.5">
                            <Button
                                aria-label="外部アプリ管理"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 rounded-xl border border-white/10 bg-transparent text-foreground/80 hover:border-accent/40 hover:bg-accent/10 hover:text-accent"
                                onClick={(event) => {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    onManageApps(profile.name);
                                }}
                                title="外部アプリ管理"
                            >
                                <Gamepad2 className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                                aria-label="起動オプション"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 rounded-xl border border-white/10 bg-transparent text-foreground/80 hover:border-accent/40 hover:bg-accent/10 hover:text-accent"
                                onClick={(event) => {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    onManageLaunchOptions(profile.name);
                                }}
                                title="起動オプション"
                            >
                                <Settings className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                                aria-label="削除"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 rounded-xl border border-transparent bg-transparent text-rose-300 hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-200"
                                onClick={(event) => {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    const confirmed = window.confirm(`プロファイル "${profile.name}" を削除しますか？`);
                                    if (confirmed) {
                                        onDelete(profile.name);
                                    }
                                }}
                                title="削除"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                        </div>
                        {isSelected && (
                            <Badge className="rounded-full border-none bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-100">
                                選択中
                            </Badge>
                        )}
                        {typeof profile.index === 'number' && (
                            <Badge className="rounded-full border-none bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-foreground/80">
                                #{profile.index}
                            </Badge>
                        )}
                        {profile.apps && profile.apps.length > 0 && (
                            <Badge className="rounded-full border border-white/15 bg-transparent px-2.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                                アプリ {profile.apps.length}
                            </Badge>
                        )}
                    </div>
                    <p className="text-xs text-muted-foreground/70">
                        {profile.description ? profile.description : (profile.apps?.length ? '外部アプリ連携が有効です' : '外部アプリ連携は未設定です')}
                    </p>
                </div>
            </div>
        </div>
    </div>
);

const ProfileList = ({
    profiles = [],
    selectedProfile = null,
    onProfileSelect = () => {},
    onProfileDelete = () => {},
    onAddProfile = () => {},
    onManageApps = () => {},
    onManageLaunchOptions = () => {},
}) => (
    <div className="glass-panel panel-section space-y-5 p-5">
        <div className="flex items-center justify-between">
            <div>
                <p className="text-xs font-semibold uppercase tracking-[0.32em] text-muted-foreground/70">Profiles</p>
                <h2 className="text-xl font-semibold text-foreground">アカウント一覧</h2>
            </div>
            {profiles.length > 0 && (
                <Button
                    onClick={onAddProfile}
                    size="sm"
                    className="rounded-2xl border border-white/10 bg-transparent px-4 py-2 text-xs font-semibold text-foreground hover:border-accent/40 hover:bg-accent/10 hover:text-accent"
                >
                    <Plus className="mr-2 h-4 w-4" />
                    プロファイル追加
                </Button>
            )}
        </div>

        {profiles.length === 0 ? (
            <EmptyProfiles onAddProfile={onAddProfile} />
        ) : (
            <>
                <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
                    {profiles.map((profile) => (
                        <ProfileRow
                            key={profile.name}
                            profile={profile}
                            isSelected={selectedProfile === profile.name}
                            onSelect={onProfileSelect}
                            onManageApps={onManageApps}
                            onManageLaunchOptions={onManageLaunchOptions}
                            onDelete={onProfileDelete}
                        />
                    ))}
                </div>

                <Button
                    onClick={onAddProfile}
                    variant="outline"
                    className="primary-glow-button mt-2 h-12 w-full rounded-2xl border border-transparent text-sm font-semibold text-primary-foreground shadow-glow"
                >
                    <Plus className="mr-2 h-4 w-4" />
                    新しいプロファイルを追加
                </Button>
            </>
        )}
    </div>
);

export default ProfileList;