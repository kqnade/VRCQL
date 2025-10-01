import React, { useState, useEffect } from 'react';

// UI Components
import { Button } from './components/ui/Button.jsx';
import { Badge } from './components/ui/Badge.jsx';

// App Components  
import ExternalAppsModal from './components/ExternalAppsModal.jsx';
import LaunchOptionsModal from './components/LaunchOptionsModal.jsx';
import LaunchSection from './components/LaunchSection.jsx';
import Notification from './components/Notification.jsx';
import ProfileList from './components/ProfileList.jsx';
import ProfileModal from './components/ProfileModal.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import TitleBar from './components/TitleBar.jsx';

// Icons
import { 
    CheckCircle,
    Database,
    Globe,
    Plus, 
    Rocket,
    Settings, 
    Sparkles,
    User
} from 'lucide-react';

const App = () => {
    // 状態管理
    const [profiles, setProfiles] = useState([]);
    const [selectedProfile, setSelectedProfile] = useState(null);
    const [selectedProfileIndex, setSelectedProfileIndex] = useState(null);
    const [loading, setLoading] = useState(true);
    const [notifications, setNotifications] = useState([]);
    
    // モーダル状態
    const [showProfileModal, setShowProfileModal] = useState(false);
    const [showExternalAppsModal, setShowExternalAppsModal] = useState(false);
    const [showLaunchOptionsModal, setShowLaunchOptionsModal] = useState(false);
    const [showSettingsModal, setShowSettingsModal] = useState(false);
    const [currentModalProfile, setCurrentModalProfile] = useState(null);
    
    // 設定状態
    const [launchPath, setLaunchPath] = useState('');
    const [backgroundImagePath, setBackgroundImagePath] = useState('');
    const [backgroundImageOpacity, setBackgroundImageOpacity] = useState(25); // percent
    const [backgroundImageBlur, setBackgroundImageBlur] = useState(0); // px
    const [backgroundImageBrightness, setBackgroundImageBrightness] = useState(100); // percent
    const [isSecureStorageAvailable, setIsSecureStorageAvailable] = useState(false);

    // 初期化
    useEffect(() => {
        // DOMの準備を待ってから初期化
        const initializeWhenReady = async () => {
            // 少し待ってから初期化（preloadスクリプトの完了を待つ）
            await new Promise(resolve => setTimeout(resolve, 50));
            await initializeApp();
            setupEventListeners();
        };
        
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initializeWhenReady);
        } else {
            initializeWhenReady();
        }
        
        return () => {
            // クリーンアップ
            try {
                if (window.electronAPI?.events?.onLaunchEvent) {
                    window.electronAPI.events.onLaunchEvent(() => {});
                }
                if (window.electronAPI?.events?.onError) {
                    window.electronAPI.events.onError(() => {});
                }
                // DOMContentLoadedイベントリスナーのクリーンアップ
                document.removeEventListener('DOMContentLoaded', initializeWhenReady);
            } catch (error) {
                console.error('クリーンアップエラー:', error);
            }
        };
    }, []);

    /**
     * Electron APIの存在確認（リトライ機能付き）
     */
    const isElectronAPIAvailable = () => {
        const api = window.electronAPI;
        return !!(
            api &&
            api.profiles &&
            api.settings &&
            api.vrchat &&
            api.system &&
            api.window
        );
    };

    /**
     * Electron APIの準備を待機
     */
    const waitForElectronAPI = async (maxRetries = 10, delay = 100) => {
        for (let i = 0; i < maxRetries; i++) {
            if (isElectronAPIAvailable()) {
                return true;
            }
            
            console.log(`Electron API waiting... (${i + 1}/${maxRetries})`);
            await new Promise(resolve => setTimeout(resolve, delay));
        }
        
        return false;
    };

    /**
     * アプリケーション初期化
     */
    const initializeApp = async () => {
        try {
            // Electron APIの準備を待機
            const isAPIReady = await waitForElectronAPI();
            if (!isAPIReady) {
                throw new Error('Electron APIが利用できません。Electronアプリケーションとして起動してください。');
            }

            console.log('Electron API準備完了');
            console.log('window.electronAPI:', window.electronAPI);
            
            // Electron APIの存在確認
            if (!isElectronAPIAvailable()) {
                console.error('Available APIs:', Object.keys(window.electronAPI || {}));
                throw new Error('Electron APIの初期化に失敗しました。');
            }

            // プロファイル読み込み
            console.log('プロファイルデータを読み込み中...');
            const profilesData = await window.electronAPI.profiles.getAll();
            console.log('プロファイルデータ取得完了:', profilesData);
            setProfiles(profilesData || []);
            
            // 現在の選択（Index）を復元
            console.log('選択中プロファイルを復元中...');
            if (window.electronAPI.profiles.getCurrent) {
                const currentIndex = await window.electronAPI.profiles.getCurrent();
                if (typeof currentIndex === 'number') {
                    setSelectedProfileIndex(currentIndex);
                    const currentProfile = (profilesData || []).find(p => p.index === currentIndex);
                    setSelectedProfile(currentProfile?.name ?? null);
                }
            }

            // 設定読み込み（launchPathと背景設定）
            const allSettings = (await window.electronAPI.settings.getAll()) || {};
            const lp = allSettings.launchPath || allSettings.vrchatPath || '';
            if (lp) setLaunchPath(lp);
            if (typeof allSettings.backgroundImagePath === 'string') setBackgroundImagePath(allSettings.backgroundImagePath);
            if (typeof allSettings.backgroundImageOpacity === 'number') setBackgroundImageOpacity(allSettings.backgroundImageOpacity);
            if (typeof allSettings.backgroundImageBlur === 'number') setBackgroundImageBlur(allSettings.backgroundImageBlur);
            if (typeof allSettings.backgroundImageBrightness === 'number') setBackgroundImageBrightness(allSettings.backgroundImageBrightness);
            
            // 新仕様では資格情報は扱わないためフラグは常に false
            setIsSecureStorageAvailable(false);
            
        } catch (error) {
            console.error('初期化エラー:', error);
            console.error('window.electronAPI state:', window.electronAPI);
            console.error('Available window properties:', Object.keys(window));
            
            // フォールバック: 基本的なデータ構造で初期化
            setProfiles([]);
            setSelectedProfile(null);
            setLaunchPath('');
            setIsSecureStorageAvailable(false);
            
            showNotification(error.message || 'アプリケーションの初期化に失敗しました', 'error');
        } finally {
            setLoading(false);
        }
    };

    /**
     * イベントリスナー設定
     */
    const setupEventListeners = () => {
        if (!window.electronAPI?.events) {
            console.warn('Electron APIのイベントリスナーが利用できません');
            return;
        }

        try {
            window.electronAPI.events.onLaunchEvent((event) => {
                showNotification(event.message, event.type);
            });
            
            window.electronAPI.events.onError((error) => {
                showNotification(error.message, 'error');
            });
        } catch (error) {
            console.error('イベントリスナー設定エラー:', error);
        }
    };

    /**
     * 通知表示
     */
    const showNotification = (message, type = 'info') => {
        const id = Date.now();
        const notification = { id, message, type };
        setNotifications(prev => [...prev, notification]);
        
        setTimeout(() => {
            removeNotification(id);
        }, 5000);
    };

    /**
     * 通知削除
     */
    const removeNotification = (id) => {
        setNotifications(prev => prev.filter(n => n.id !== id));
    };

    /**
     * プロファイル選択
     */
    const handleProfileSelect = async (profileName) => {
        setSelectedProfile(profileName);
        const p = profiles.find(pp => pp.name === profileName);
        const index = p?.index ?? null;
        setSelectedProfileIndex(index);
        
        try {
            if (window.electronAPI?.profiles?.setCurrent && typeof index === 'number') {
                await window.electronAPI.profiles.setCurrent(index);
            }
        } catch (error) {
            console.error('プロファイル選択の保存エラー:', error);
        }
    };

    /**
     * プロファイル作成
     */
    const handleProfileCreate = async (profileData) => {
        if (!window.electronAPI?.profiles?.create) {
            const error = new Error('プロファイル作成APIが利用できません');
            showNotification(error.message, 'error');
            throw error;
        }

        try {
            await window.electronAPI.profiles.create(profileData);
            const updatedProfiles = await window.electronAPI.profiles.getAll();
            setProfiles(updatedProfiles || []);
            showNotification('プロファイルを作成しました', 'success');
        } catch (error) {
            console.error('プロファイル作成エラー:', error);
            showNotification(error.message || 'プロファイルの作成に失敗しました', 'error');
            throw error;
        }
    };

    /**
     * プロファイル削除
     */
    const handleProfileDelete = async (profileName) => {
        if (!window.electronAPI?.profiles?.delete) {
            const error = new Error('プロファイル削除APIが利用できません');
            showNotification(error.message, 'error');
            throw error;
        }

        try {
            await window.electronAPI.profiles.delete(profileName);
            const updatedProfiles = await window.electronAPI.profiles.getAll();
            setProfiles(updatedProfiles || []);
            
            if (selectedProfile === profileName) {
                setSelectedProfile(null);
                setSelectedProfileIndex(null);
                if (window.electronAPI?.profiles?.setCurrent) {
                    await window.electronAPI.profiles.setCurrent(null);
                }
            }
            
            showNotification('プロファイルを削除しました', 'success');
        } catch (error) {
            console.error('プロファイル削除エラー:', error);
            showNotification(error.message || 'プロファイルの削除に失敗しました', 'error');
            throw error;
        }
    };

    /**
     * 設定保存
     */
    const handleSettingsSave = async (settings) => {
        if (!window.electronAPI?.settings?.set) {
            const error = new Error('設定保存APIが利用できません');
            showNotification(error.message, 'error');
            throw error;
        }

        try {
            // 起動パス設定（launch.exe）。古いキー名(vrchatPath)も入力があれば受け付ける
            const newLaunchPath = settings.launchPath ?? settings.vrchatPath;
            if (typeof newLaunchPath === 'string' && newLaunchPath && newLaunchPath !== launchPath) {
                await window.electronAPI.settings.set('launchPath', newLaunchPath);
                setLaunchPath(newLaunchPath);
                showNotification('VRChat Launcher のパスを設定しました', 'success');
            }

            // 背景画像パス
            if (typeof settings.backgroundImagePath === 'string') {
                await window.electronAPI.settings.set('backgroundImagePath', settings.backgroundImagePath);
                setBackgroundImagePath(settings.backgroundImagePath);
                showNotification('背景画像を更新しました', 'success');
            }

            // 背景トーン設定（不透明度・ぼかし・明るさ）
            if (typeof settings.backgroundImageOpacity === 'number') {
                await window.electronAPI.settings.set('backgroundImageOpacity', settings.backgroundImageOpacity);
                setBackgroundImageOpacity(settings.backgroundImageOpacity);
            }
            if (typeof settings.backgroundImageBlur === 'number') {
                await window.electronAPI.settings.set('backgroundImageBlur', settings.backgroundImageBlur);
                setBackgroundImageBlur(settings.backgroundImageBlur);
            }
            if (typeof settings.backgroundImageBrightness === 'number') {
                await window.electronAPI.settings.set('backgroundImageBrightness', settings.backgroundImageBrightness);
                setBackgroundImageBrightness(settings.backgroundImageBrightness);
            }

        } catch (error) {
            console.error('設定保存エラー:', error);
            showNotification(error.message || '設定の保存に失敗しました', 'error');
            throw error;
        }
    };

    /**
     * VRChat起動
     */
    const handleVRChatLaunch = async (isVRMode) => {
        if (!selectedProfile || typeof selectedProfileIndex !== 'number') {
            showNotification('プロファイルを選択してください', 'error');
            return;
        }

        // プロトコル起動によりVRChatパスは不要になったためブロックしない

        if (!window.electronAPI?.vrchat) {
            showNotification('VRChat起動APIが利用できません', 'error');
            return;
        }

        try {
            if (isVRMode) {
                if (!window.electronAPI.vrchat.launchVR) {
                    throw new Error('VR起動APIが利用できません');
                }
                await window.electronAPI.vrchat.launchVR(selectedProfileIndex);
            } else {
                if (!window.electronAPI.vrchat.launchDesktop) {
                    throw new Error('デスクトップ起動APIが利用できません');
                }
                await window.electronAPI.vrchat.launchDesktop(selectedProfileIndex);
            }
        } catch (error) {
            console.error('VRChat起動エラー:', error);
            showNotification(error.message || 'VRChatの起動に失敗しました', 'error');
        }
    };

    /**
     * 起動オプション保存
     */
    const handleLaunchOptionsSave = async (profileNameOrOptions, options) => {
        if (!window.electronAPI?.profiles) {
            const error = new Error('プロファイルAPIが利用できません');
            showNotification(error.message, 'error');
            throw error;
        }

        try {
            if (options === undefined) {
                // グローバル設定の場合
                if (!window.electronAPI.profiles.saveGlobalLaunchOptions) {
                    throw new Error('グローバル起動オプション保存APIが利用できません');
                }
                await window.electronAPI.profiles.saveGlobalLaunchOptions(profileNameOrOptions);
                showNotification('グローバル起動オプションを保存しました', 'success');
            } else {
                // プロファイル設定の場合
                if (!window.electronAPI.profiles.saveLaunchOptions) {
                    throw new Error('起動オプション保存APIが利用できません');
                }
                await window.electronAPI.profiles.saveLaunchOptions(profileNameOrOptions, options);
                showNotification('起動オプションを保存しました', 'success');
            }
        } catch (error) {
            console.error('起動オプション保存エラー:', error);
            showNotification(error.message || '起動オプションの保存に失敗しました', 'error');
            throw error;
        }
    };

    const statItems = [
        {
            id: 'profiles',
            label: 'Profiles',
            value: `${profiles.length}`,
            description: profiles.length > 0 ? `${profiles.length}個のプロファイルを管理中` : 'プロファイルを作成してスタート',
            icon: User,
            iconBg: 'bg-emerald-500/15 text-emerald-200',
        },
        {
            id: 'selected-profile',
            label: 'Selected',
            value: selectedProfile ?? '未選択',
            description: selectedProfile ? '起動準備ができています' : '左からプロファイルを選択',
            icon: CheckCircle,
            iconBg: 'bg-blue-500/15 text-blue-200',
        },
        {
            id: 'launcher-status',
            label: 'Launcher Path',
            value: launchPath ? 'Ready' : '未設定',
            description: launchPath ? '起動先が登録されています' : '設定からlaunch.exeのパスを登録',
            icon: Rocket,
            iconBg: 'bg-purple-500/15 text-purple-200',
        },
        // 認証情報は扱わないためステータスは削除
    ];

    // Quick actions moved to TitleBar as icon-only buttons
    const openGlobalLaunchOptions = () => {
        setCurrentModalProfile('global');
        setShowLaunchOptionsModal(true);
    };
    const openSettings = () => setShowSettingsModal(true);

    // ローディング状態
    if (loading) {
        return (
            <div className="flex h-screen flex-col text-foreground">
                <TitleBar onOpenGlobalLaunchOptions={openGlobalLaunchOptions} onOpenSettings={openSettings} />
                <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-background">
                    <div className="pointer-events-none absolute -left-24 top-10 h-64 w-64 rounded-full bg-accent/25 blur-3xl" />
                    <div className="pointer-events-none absolute -bottom-20 right-0 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
                    <div className="relative glass-panel flex w-full max-w-lg flex-col items-center gap-4 rounded-3xl px-10 py-12 text-center">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-accent">
                            <Sparkles className="h-7 w-7" />
                        </div>
                        <h2 className="text-2xl font-semibold">初期化しています</h2>
                        <p className="text-sm text-muted-foreground/75">
                            プロファイルと設定を読み込み中です。しばらくお待ちください。
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-screen flex-col text-foreground">
            <TitleBar onOpenGlobalLaunchOptions={openGlobalLaunchOptions} onOpenSettings={openSettings} />

            <div className="relative flex flex-1 overflow-x-hidden overflow-y-auto pt-16">
                {backgroundImagePath && (
                    <div
                        aria-hidden
                        className="pointer-events-none absolute inset-0 z-0"
                        style={{
                            backgroundImage: `url('${backgroundImagePath.replace(/\\\\/g, '/')}')`,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                            opacity: Math.max(0, Math.min(1, (backgroundImageOpacity ?? 25) / 100)),
                            filter: `blur(${backgroundImageBlur ?? 0}px) brightness(${backgroundImageBrightness ?? 100}%)`,
                        }}
                    />
                )}
                {/* Decorative gradient blobs removed per spec for cleaner look */}

                <main className="relative flex-1 overflow-y-auto">
                    <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-6 py-10 lg:px-10">
                        {/* Hero section removed as requested */}

                        <section className="grid gap-8 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
                            <div className="space-y-6">
                                <ProfileList
                                    profiles={profiles}
                                    selectedProfile={selectedProfile}
                                    onProfileSelect={handleProfileSelect}
                                    onProfileDelete={handleProfileDelete}
                                    onAddProfile={() => setShowProfileModal(true)}
                                    onManageApps={(profile) => {
                                        setCurrentModalProfile(profile);
                                        setShowExternalAppsModal(true);
                                    }}
                                    onManageLaunchOptions={(profile) => {
                                        setCurrentModalProfile(profile);
                                        setShowLaunchOptionsModal(true);
                                    }}
                                />
                                <div className="glass-panel panel-section space-y-4">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-accent">
                                            <Database className="h-6 w-6" />
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-[0.32em] text-muted-foreground/70">
                                                External Apps
                                            </p>
                                            <h3 className="text-lg font-semibold text-foreground">
                                                プロファイルごとの連携状態
                                            </h3>
                                        </div>
                                    </div>
                                    <div className="space-y-2 text-sm text-muted-foreground/70">
                                        <p>外部アプリはプロファイルの「ゲームパッド」アイコンから設定できます。</p>
                                        <p>VRChat起動と同時に自動で立ち上がるので、配信や録画の準備もスムーズです。</p>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-8">
                                <LaunchSection
                                    selectedProfile={selectedProfile}
                                    profiles={profiles}
                                    launchPath={launchPath}
                                    onLaunch={handleVRChatLaunch}
                                    onCreateProfile={() => setShowProfileModal(true)}
                                />

                                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
                                    {statItems.map(({ id, label, value, description, icon: Icon, iconBg }) => (
                                        <div key={id} className="stat-card">
                                            <div className="flex items-center justify-between">
                                                <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${iconBg}`}>
                                                    <Icon className="h-5 w-5" />
                                                </div>
                                                <Badge className="rounded-full border-none bg-white/10 text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground/70">
                                                    {label}
                                                </Badge>
                                            </div>
                                            <div>
                                                <p className="stat-card-value">{value}</p>
                                                <p className="text-xs text-muted-foreground/70">{description}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </section>

                        {/* Quick Actions section removed; actions available in TitleBar */}
                    </div>
                </main>
            </div>

            {/* モーダル */}
            {showProfileModal && (
                <ProfileModal
                    onClose={() => setShowProfileModal(false)}
                    onSave={handleProfileCreate}
                />
            )}

            {showExternalAppsModal && currentModalProfile && (
                <ExternalAppsModal
                    profileName={currentModalProfile}
                    onClose={() => {
                        setShowExternalAppsModal(false);
                        setCurrentModalProfile(null);
                    }}
                    onNotify={showNotification}
                />
            )}

            {showLaunchOptionsModal && currentModalProfile && (
                <LaunchOptionsModal
                    profileName={currentModalProfile}
                    isGlobal={currentModalProfile === 'global'}
                    onClose={() => {
                        setShowLaunchOptionsModal(false);
                        setCurrentModalProfile(null);
                    }}
                    onSave={handleLaunchOptionsSave}
                    onNotify={showNotification}
                />
            )}

            {showSettingsModal && (
                <SettingsModal
                    initialSettings={{
                        launchPath,
                        backgroundImagePath,
                        backgroundImageOpacity,
                        backgroundImageBlur,
                        backgroundImageBrightness,
                    }}
                    onClose={() => setShowSettingsModal(false)}
                    onSave={handleSettingsSave}
                />
            )}

            {/* Cleanup complete */}

            {/* 通知 */}
            {notifications.map(notification => (
                <Notification
                    key={notification.id}
                    {...notification}
                    onClose={() => removeNotification(notification.id)}
                />
            ))}
        </div>
    );
};

export default App;