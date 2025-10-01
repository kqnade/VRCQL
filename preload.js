const { contextBridge, ipcRenderer } = require('electron');

/**
 * Preloadスクリプト - renderer<->main間の安全なIPC通信ブリッジ
 */

console.log('Preload script: Starting initialization...');

try {
    // セキュアなAPI公開
    contextBridge.exposeInMainWorld('electronAPI', {
        // プロファイル管理
        profiles: {
            // プロファイル一覧
            getAll: () => ipcRenderer.invoke('profiles:getAll'),
            // 作成・更新・削除
            create: (profileData) => ipcRenderer.invoke('profiles:create', profileData),
            update: (index, patch) => ipcRenderer.invoke('profiles:update', index, patch),
            delete: (profileRef) => ipcRenderer.invoke('profiles:delete', profileRef),
            // 選択中プロフィール（Index）
            getCurrent: () => ipcRenderer.invoke('profiles:getCurrent'),
            setCurrent: (profileIndex) => ipcRenderer.invoke('profiles:setCurrent', profileIndex),
            // 起動オプション
            getLaunchOptions: (profileRef) => ipcRenderer.invoke('profiles:getLaunchOptions', profileRef),
            saveLaunchOptions: (profileName, options) => ipcRenderer.invoke('profiles:saveLaunchOptions', profileName, options),
            // グローバル起動オプション
            getGlobalLaunchOptions: () => ipcRenderer.invoke('profiles:getGlobalLaunchOptions'),
            saveGlobalLaunchOptions: (options) => ipcRenderer.invoke('profiles:saveGlobalLaunchOptions', options),
        },

        // 外部アプリ管理
        externalApps: {
            // アプリをプロファイルに追加
            add: (profileName, appData) => ipcRenderer.invoke('externalApps:add', profileName, appData),
            
            // アプリをプロファイルから削除
            remove: (profileName, appName) => ipcRenderer.invoke('externalApps:remove', profileName, appName),
            
            // プロファイルのアプリ一覧取得
            getForProfile: (profileName) => ipcRenderer.invoke('externalApps:getForProfile', profileName),
        },

        // VRChat起動管理
        vrchat: {
            // Desktop モードで起動
            launchDesktop: (profileName) => ipcRenderer.invoke('vrchat:launchDesktop', profileName),
            
            // VR モードで起動
            launchVR: (profileName) => ipcRenderer.invoke('vrchat:launchVR', profileName),
            
            // VRChat プロセス確認
            isRunning: () => ipcRenderer.invoke('vrchat:isRunning'),
            
            // VRChat プロセス終了
            kill: () => ipcRenderer.invoke('vrchat:kill'),
        },

        // システム管理
        system: {
            // ファイル選択ダイアログ
            selectFile: (options) => ipcRenderer.invoke('system:selectFile', options),
            
            // フォルダー選択ダイアログ
            selectDirectory: (options) => ipcRenderer.invoke('system:selectDirectory', options),
            
            // ファイルエクスプローラーで開く
            showItemInFolder: (path) => ipcRenderer.invoke('system:showItemInFolder', path),
            
            // 外部リンクを開く
            openExternal: (url) => ipcRenderer.invoke('system:openExternal', url),
        },

        // ウィンドウ管理
        window: {
            // 最小化
            minimize: () => ipcRenderer.invoke('window:minimize'),
            
            // 最大化
            maximize: () => ipcRenderer.invoke('window:maximize'),
            
            // 最大化状態
            isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
            
            // 閉じる
            close: () => ipcRenderer.invoke('window:close'),
            
            // ウィンドウ境界取得
            getBounds: () => ipcRenderer.invoke('window:getBounds'),
            
            // ウィンドウ境界設定
            setBounds: (bounds) => ipcRenderer.invoke('window:setBounds', bounds),
        },

        // セキュリティ管理（廃止: 認証情報は扱わない）

        // データ管理（バックアップ機能は廃止）

        // 設定管理
        settings: {
            // 設定取得
            get: (key) => ipcRenderer.invoke('settings:get', key),
            
            // 設定保存
            set: (key, value) => ipcRenderer.invoke('settings:set', key, value),
            
            // 全設定取得
            getAll: () => ipcRenderer.invoke('settings:getAll'),
        },

        // イベント管理
        events: {
            // 起動イベントリスナー
            onLaunchEvent: (callback) => {
                const listener = (event, ...args) => callback(...args);
                ipcRenderer.on('launch-event', listener);
                
                // クリーンアップ関数を返す
                return () => {
                    ipcRenderer.removeListener('launch-event', listener);
                };
            },
            
            // エラーイベントリスナー
            onError: (callback) => {
                const listener = (event, ...args) => callback(...args);
                ipcRenderer.on('error-event', listener);
                
                return () => {
                    ipcRenderer.removeListener('error-event', listener);
                };
            }
        },

        // アプリケーション情報
        app: {
            // バージョン情報取得
            getVersion: () => ipcRenderer.invoke('app:getVersion'),
            
            // プラットフォーム情報取得
            getPlatform: () => ipcRenderer.invoke('app:getPlatform'),
        },

        // バージョン情報
        versions: () => ({
            node: process.versions.node,
            chrome: process.versions.chrome,
            electron: process.versions.electron
        }),
        
        // デバッグログ
        log: (message) => console.log('[Renderer]', message),
    });

    console.log('Preload script: electronAPI exposed successfully');
} catch (error) {
    console.error('Preload script error:', error);
}