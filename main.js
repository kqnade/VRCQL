const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs').promises;
const { execFile } = require('child_process');
const { promisify } = require('util');
const crypto = require('crypto');
const execFilePromise = promisify(execFile);

// NOTE: As of the new spec, credentials are not handled/stored by the launcher.
// const SecureStorage = require('./secure-storage');

/**
 * Electronメインプロセス - アプリケーションの中核
 */

let mainWindow = null;
let profilesData = { profiles: [], currentProfileIndex: null };
let settingsData = { launchPath: '', windowBounds: null };

// 設定保存先（ユーザーデータディレクトリ）
function getConfigDir() {
    // Electron portable/exe でも書き込み可能な userData を使用
    return app.getPath('userData');
}

function getProfilesPath() {
    return path.join(getConfigDir(), 'profiles.json');
}

function getSettingsPath() {
    return path.join(getConfigDir(), 'settings.json');
}

async function ensureConfigDir() {
    const dir = getConfigDir();
    try {
        await fs.mkdir(dir, { recursive: true });
    } catch (e) {
        // ignore if exists
    }
}

/**
 * 暗号化・復号化ユーティリティ
 */

// AES-256-GCMを使用した暗号化
function encryptData(data, password) {
    try {
        // パスワードからキーを生成（PBKDF2使用）
        const salt = crypto.randomBytes(16);
        const key = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256');
        
        // 初期化ベクトルを生成
        const iv = crypto.randomBytes(12);
        
        // 暗号化
        const cipher = crypto.createCipherGCM('aes-256-gcm', key);
        cipher.setAAD(Buffer.from('VRCQL_DATA', 'utf8'));
        
        let encrypted = cipher.update(JSON.stringify(data), 'utf8', 'hex');
        encrypted += cipher.final('hex');
        
        // 認証タグを取得
        const authTag = cipher.getAuthTag();
        
        // 結果をまとめる
        const result = {
            version: '1.0',
            algorithm: 'aes-256-gcm',
            salt: salt.toString('hex'),
            iv: iv.toString('hex'),
            authTag: authTag.toString('hex'),
            data: encrypted
        };
        
        return Buffer.from(JSON.stringify(result)).toString('base64');
    } catch (error) {
        throw new Error(`暗号化に失敗しました: ${error.message}`);
    }
}

// AES-256-GCMを使用した復号化
function decryptData(encryptedData, password) {
    try {
        // Base64デコード
        const decoded = JSON.parse(Buffer.from(encryptedData, 'base64').toString());
        
        if (decoded.version !== '1.0' || decoded.algorithm !== 'aes-256-gcm') {
            throw new Error('サポートされていない暗号化形式です');
        }
        
        // バイナリデータに変換
        const salt = Buffer.from(decoded.salt, 'hex');
        const iv = Buffer.from(decoded.iv, 'hex');
        const authTag = Buffer.from(decoded.authTag, 'hex');
        
        // パスワードからキーを生成
        const key = crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256');
        
        // 復号化
        const decipher = crypto.createDecipherGCM('aes-256-gcm', key);
        decipher.setAAD(Buffer.from('VRCQL_DATA', 'utf8'));
        decipher.setAuthTag(authTag);
        
        let decrypted = decipher.update(decoded.data, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        
        return JSON.parse(decrypted);
    } catch (error) {
        throw new Error(`復号化に失敗しました: ${error.message}`);
    }
}

/**
 * メインウィンドウの作成
 */
function createWindow() {
    // 前回のウィンドウサイズ・位置を復元
    const defaultBounds = {
        width: 800,
        height: 600,
        x: undefined,
        y: undefined
    };

    const bounds = { ...defaultBounds, ...settingsData.windowBounds };

    mainWindow = new BrowserWindow({
        ...bounds,
        minWidth: 600,
        minHeight: 400,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js'),
            // GPU問題を回避
            webSecurity: false
        },
        title: 'VRCQL - VRChat Launcher',
        // icon: path.join(__dirname, 'assets', 'icon.png'), // アイコンファイルがある場合
        show: false, // 準備完了まで非表示
        frame: false, // デフォルトフレームを非表示
        titleBarStyle: 'hidden' // タイトルバーを隠す
    });

    // HTMLファイルのロード
    const isDev = process.argv.includes('--dev') || process.env.NODE_ENV === 'development';
    const openDevtools = process.argv.includes('--devtools') || process.env.OPEN_DEVTOOLS === '1';
    if (isDev) {
        // 開発モード: リアルタイムリロード
        mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
        if (openDevtools) {
            mainWindow.webContents.openDevTools();
        }
    } else {
        // 本番モード: ビルド済みファイル
        mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));
    }

    // 準備完了時に表示
    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });

    // ウィンドウ状態の保存
    mainWindow.on('close', async () => {
        settingsData.windowBounds = mainWindow.getBounds();
        await saveSettings();
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

/**
 * プロファイルデータの読み込み
 */
async function loadProfiles() {
    try {
        await ensureConfigDir();
        const configPath = getProfilesPath();
        let data;
        try {
            data = await fs.readFile(configPath, 'utf-8');
        } catch (readErr) {
            // 初回移行: バンドル隣接のファイルがあれば読み込んで userData に保存
            const bundledPath = path.join(__dirname, 'profiles.json');
            try {
                const bundled = await fs.readFile(bundledPath, 'utf-8');
                await fs.writeFile(configPath, bundled);
                data = bundled;
            } catch (_) {
                // 何もなければ新規作成
                profilesData = { profiles: [], currentProfileIndex: null };
                await saveProfiles();
                return;
            }
        }
        profilesData = JSON.parse(data);

        // Migration to new schema
        let migrated = false;
        if (!Array.isArray(profilesData.profiles)) {
            profilesData.profiles = [];
            migrated = true;
        }

        const seen = new Set();
        profilesData.profiles = profilesData.profiles.map((p, i) => {
            const index = typeof p.index === 'number' ? p.index : i + 1;
            seen.add(index);
            const description = p.description ?? p.username ?? '';
            const args = typeof p.args === 'string' ? p.args : (p.launchOptions?.customArgs ?? '');
            const apps = Array.isArray(p.apps) ? p.apps : [];
            if (p.username !== undefined || p.launchOptions !== undefined || p.args === undefined || p.description === undefined || p.index === undefined) migrated = true;
            return { name: p.name, description, args, index, apps };
        });

        if (profilesData.lastSelectedProfile !== undefined) {
            if (profilesData.currentProfileIndex == null) {
                const found = profilesData.profiles.find(pp => pp.name === profilesData.lastSelectedProfile);
                profilesData.currentProfileIndex = found ? found.index : null;
            }
            delete profilesData.lastSelectedProfile;
            migrated = true;
        }

        if (migrated) await saveProfiles();
    } catch (error) {
        console.log('Failed to load profiles, creating new one:', error?.message);
        profilesData = { profiles: [], currentProfileIndex: null };
        await saveProfiles();
    }
}

/**
 * プロファイルデータの保存
 */
async function saveProfiles() {
    try {
        await ensureConfigDir();
        await fs.writeFile(getProfilesPath(), JSON.stringify(profilesData, null, 2));
    } catch (error) {
        console.error('Failed to save profiles:', error);
        throw error;
    }
}

/**
 * 設定データの読み込み
 */
async function loadSettings() {
    try {
        await ensureConfigDir();
        const configPath = getSettingsPath();
        let data;
        try {
            data = await fs.readFile(configPath, 'utf-8');
        } catch (readErr) {
            // 初回移行: バンドル隣接のファイルがあれば読み込んで userData に保存
            const bundledPath = path.join(__dirname, 'settings.json');
            try {
                const bundled = await fs.readFile(bundledPath, 'utf-8');
                await fs.writeFile(configPath, bundled);
                data = bundled;
            } catch (_) {
                // 何もなければデフォルトを保存
                await saveSettings();
                return;
            }
        }
        const incoming = JSON.parse(data);
        // Migration: vrchatPath -> launchPath
        if (!incoming.launchPath && incoming.vrchatPath) {
            incoming.launchPath = incoming.vrchatPath;
            delete incoming.vrchatPath;
            // Persist migrated settings
            settingsData = { ...settingsData, ...incoming };
            await saveSettings();
        } else {
            settingsData = { ...settingsData, ...incoming };
        }
    } catch (error) {
        console.log('No settings file found, creating new one');
        await saveSettings();
    }
}

/**
 * 設定データの保存
 */
async function saveSettings() {
    try {
        await ensureConfigDir();
        await fs.writeFile(getSettingsPath(), JSON.stringify(settingsData, null, 2));
    } catch (error) {
        console.error('Failed to save settings:', error);
    }
}

/**
 * グローバル設定とプロファイル設定をマージする
 */
function mergeLaunchOptions(globalOptions, profileOptions) {
    const merged = { ...globalOptions };
    
    // プロファイル固有の設定があれば上書き
    Object.keys(profileOptions).forEach(key => {
        if (profileOptions[key] !== undefined && profileOptions[key] !== null) {
            if (key === 'osc' && typeof profileOptions[key] === 'object') {
                // OSC設定は個別にマージ
                merged[key] = {
                    ...merged[key],
                    ...profileOptions[key]
                };
            } else {
                merged[key] = profileOptions[key];
            }
        }
    });
    
    return merged;
}

/**
 * 起動オプションから引数を生成する
 */
function buildLaunchArgs(launchOptions, isVRMode) {
    const args = [];

    // VR/デスクトップモード
    if (isVRMode || launchOptions.vr) {
        args.push('--vr');
    } else {
        args.push('--no-vr');
    }

    // 基本オプション
    if (launchOptions.profile && launchOptions.profile > 0) {
        args.push(`--profile=${launchOptions.profile}`);
    }

    if (launchOptions.fps && launchOptions.fps > 0) {
        args.push(`--fps=${launchOptions.fps}`);
    }

    // デバッグオプション
    if (launchOptions.enableDebugGui) {
        args.push('--enable-debug-gui');
    }

    if (launchOptions.enableSdkLogLevels) {
        args.push('--enable-sdk-log-levels');
    }

    if (launchOptions.enableUdonDebugLogging) {
        args.push('--enable-udon-debug-logging');
    }

    // 一般オプション
    if (launchOptions.skipRegistryInstall) {
        args.push('--skip-registry-install');
    }

    if (launchOptions.midi && launchOptions.midi.trim()) {
        args.push(`--midi=${launchOptions.midi.trim()}`);
    }

    if (launchOptions.watchWorlds) {
        args.push('--watch-worlds');
    }

    if (launchOptions.watchAvatars) {
        args.push('--watch-avatars');
    }

    if (launchOptions.ignoreTrackers && launchOptions.ignoreTrackers.trim()) {
        args.push(`--ignore-trackers=${launchOptions.ignoreTrackers.trim()}`);
    }

    // ビデオオプション
    if (launchOptions.disableHwVideoDecoding) {
        args.push('--disable-hw-video-decoding');
    } else if (launchOptions.enableHwVideoDecoding) {
        args.push('--enable-hw-video-decoding');
    }

    if (launchOptions.disableAmdStutterWorkaround) {
        args.push('--disable-amd-stutter-workaround');
    }

    // OSCオプション
    if (launchOptions.osc && (launchOptions.osc.inPort || launchOptions.osc.outIP || launchOptions.osc.outPort)) {
        const inPort = launchOptions.osc.inPort || 9000;
        const outIP = launchOptions.osc.outIP || '127.0.0.1';
        const outPort = launchOptions.osc.outPort || 9001;
        args.push(`--osc=${inPort}:${outIP}:${outPort}`);
    }

    // パフォーマンスオプション
    if (launchOptions.affinity && launchOptions.affinity.trim()) {
        args.push(`--affinity=${launchOptions.affinity.trim()}`);
    }

    if (launchOptions.processPriority && launchOptions.processPriority !== 0) {
        args.push(`--process-priority=${launchOptions.processPriority}`);
    }

    if (launchOptions.mainThreadPriority && launchOptions.mainThreadPriority !== 0) {
        args.push(`--main-thread-priority=${launchOptions.mainThreadPriority}`);
    }

    if (launchOptions.enforceWorldServerChecks) {
        args.push('--enforce-world-server-checks');
    }

    // 画面オプション
    if (launchOptions.screenWidth && launchOptions.screenWidth > 0) {
        args.push(`-screen-width`);
        args.push(launchOptions.screenWidth.toString());
    }

    if (launchOptions.screenHeight && launchOptions.screenHeight > 0) {
        args.push(`-screen-height`);
        args.push(launchOptions.screenHeight.toString());
    }

    if (launchOptions.screenFullscreen) {
        args.push(`-screen-fullscreen`);
        args.push('1');
    }

    if (launchOptions.monitor && launchOptions.monitor > 0) {
        args.push(`-monitor`);
        args.push(launchOptions.monitor.toString());
    }

    // カスタム引数
    if (launchOptions.customArgs && launchOptions.customArgs.trim()) {
        const customArgs = launchOptions.customArgs.trim().split(/\s+/);
        args.push(...customArgs);
    }

    return args;
}

/**
 * VRChatを起動する
 */
async function launchVRChat(profileRef, isVRMode = false) {
    try {
        // VRChatのパスチェック
        if (!settingsData.launchPath) {
            throw new Error('VRChatのパスが設定されていません');
        }

        // グローバル設定とプロファイル設定を取得・マージ
        const globalOptions = profilesData.globalLaunchOptions || {};
        let profile = null;
        if (typeof profileRef === 'number') {
            profile = profilesData.profiles.find(p => p.index === profileRef);
        } else if (typeof profileRef === 'string') {
            profile = profilesData.profiles.find(p => p.name === profileRef);
        }
        const profileOptions = profile ? (profile.launchOptions || {}) : {};
        
        // 設定をマージ（プロファイル設定がグローバル設定を上書き）
        const launchOptions = mergeLaunchOptions(globalOptions, profileOptions);
        // Always pass the profile index
        if (profile && typeof profile.index === 'number') {
            launchOptions.profile = profile.index;
        }

        // 起動引数を構築
        const args = buildLaunchArgs(launchOptions, isVRMode);
        if (profile && typeof profile.args === 'string' && profile.args.trim()) {
            args.push(...profile.args.trim().split(/\s+/));
        }

    console.log(`Launching VRChat for profile "${profile?.name ?? profileRef}" with args: ${args.join(' ')}`);

        // VRChat起動（非同期で起動し、プロセス終了を待たない）
        const vrchatProcess = execFile(settingsData.launchPath, args, (error) => {
            if (error && error.code !== 0) {
                console.error('VRChat launch error:', error);
                const payload = {
                    type: 'launch-failed',
                    message: `VRChatの起動に失敗しました: ${error.message}`
                };
                // Send both channel name styles for compatibility
                mainWindow.webContents.send('error:event', payload);
                mainWindow.webContents.send('error-event', payload);
            }
        });

        console.log(`VRChat process started (PID: ${vrchatProcess.pid})`);

        // 外部アプリケーションも起動
    await launchExternalApps(profile?.name ?? String(profileRef));

        const launchPayload = {
            type: 'vrchat-launched',
            profileName: profile?.name ?? String(profileRef),
            mode: isVRMode ? 'VR' : 'Desktop',
            launchArgs: args
        };
        mainWindow.webContents.send('launch:event', launchPayload);
        mainWindow.webContents.send('launch-event', launchPayload);

        return true;
    } catch (error) {
        console.error('VRChat launch failed:', error);
        mainWindow.webContents.send('error:event', {
            type: 'launch-failed',
            message: error.message
        });
        throw error;
    }
}

/**
 * 外部アプリケーションを起動する
 */
async function launchExternalApps(profileName) {
    const profile = profilesData.profiles.find(p => p.name === profileName);
    if (!profile || !profile.apps || profile.apps.length === 0) return;

    console.log(`Launching ${profile.apps.length} external apps for profile: ${profileName}`);

    for (const app of profile.apps) {
        try {
            // 外部アプリを非同期で起動（プロセス終了を待たない）
            const appProcess = execFile(app.path, app.args || [], (error) => {
                if (error && error.code !== 0) {
                    console.error(`Failed to launch ${app.name}:`, error);
                    const payload = {
                        type: 'external-app-launch-failed',
                        message: `外部アプリ "${app.name}" の起動に失敗しました: ${error.message}`
                    };
                    mainWindow.webContents.send('error:event', payload);
                    mainWindow.webContents.send('error-event', payload);
                }
            });

            console.log(`External app launched: ${app.name} (PID: ${appProcess.pid})`);
            
            // 少し間隔を空けて次のアプリを起動
            await new Promise(resolve => setTimeout(resolve, 500));
            
        } catch (error) {
            console.error(`Failed to launch ${app.name}:`, error);
            const payload = {
                type: 'external-app-launch-failed',
                message: `外部アプリ "${app.name}" の起動に失敗しました: ${error.message}`
            };
            mainWindow.webContents.send('error:event', payload);
            mainWindow.webContents.send('error-event', payload);
        }
    }
}

// IPC ハンドラー設定
function setupIpcHandlers() {
    // プロファイル管理
    ipcMain.handle('profiles:getAll', async () => {
        return profilesData.profiles.map(p => ({
            name: p.name,
            description: p.description ?? '',
            args: p.args ?? '',
            index: p.index,
            apps: p.apps || []
        }));
    });

    ipcMain.handle('profiles:create', async (event, profileData) => {
        const { name, description = '', args = '' } = profileData || {};
        if (!name || !name.trim()) throw new Error('プロフィール名は必須です');

        // 重複チェック（名前）
        if (profilesData.profiles.some(p => p.name === name)) {
            throw new Error('同じ名前のプロファイルが既に存在します');
        }

        // index 採番
        const used = new Set(profilesData.profiles.map(p => p.index));
        let next = 1; while (used.has(next)) next++;

        profilesData.profiles.push({ name, description, args, index: next, apps: [] });
        await saveProfiles();
        return { index: next };
    });

    ipcMain.handle('profiles:delete', async (event, profileRef) => {
        let removed = null;
        profilesData.profiles = profilesData.profiles.filter(p => {
            const match = (typeof profileRef === 'number') ? p.index === profileRef : p.name === profileRef;
            if (match) removed = p;
            return !match;
        });

        if (removed && profilesData.currentProfileIndex === removed.index) {
            profilesData.currentProfileIndex = null;
        }

        await saveProfiles();
        return true;
    });

    // Credentials are no longer handled by the launcher per new spec.

    ipcMain.handle('profiles:getCurrent', async () => {
        return profilesData.currentProfileIndex ?? null;
    });

    ipcMain.handle('profiles:setCurrent', async (event, profileIndex) => {
        profilesData.currentProfileIndex = typeof profileIndex === 'number' ? profileIndex : null;
        await saveProfiles();
        return true;
    });

    // 起動オプション管理
    ipcMain.handle('profiles:getLaunchOptions', async (event, profileNameOrIndex) => {
        const profile = (typeof profileNameOrIndex === 'number')
            ? profilesData.profiles.find(p => p.index === profileNameOrIndex)
            : profilesData.profiles.find(p => p.name === profileNameOrIndex);
        return profile ? (profile.launchOptions || {}) : {};
    });

    ipcMain.handle('profiles:saveLaunchOptions', async (event, profileName, options) => {
        const profile = profilesData.profiles.find(p => p.name === profileName);
        if (!profile) {
            throw new Error('プロファイルが見つかりません');
        }

        profile.launchOptions = options;
        await saveProfiles();
        return true;
    });

    // グローバル起動オプション管理
    ipcMain.handle('profiles:getGlobalLaunchOptions', async () => {
        return profilesData.globalLaunchOptions || {};
    });

    ipcMain.handle('profiles:saveGlobalLaunchOptions', async (event, options) => {
        profilesData.globalLaunchOptions = options;
        await saveProfiles();
        return true;
    });

    // 外部アプリ管理
    ipcMain.handle('externalApps:add', async (event, profileRef, appData) => {
        const profile = (typeof profileRef === 'number')
            ? profilesData.profiles.find(p => p.index === profileRef)
            : profilesData.profiles.find(p => p.name === profileRef);
        if (!profile) {
            throw new Error('プロファイルが見つかりません');
        }

        if (!profile.apps) profile.apps = [];
        
        // 重複チェック
        if (profile.apps.some(app => app.name === appData.name)) {
            throw new Error('同じ名前のアプリケーションが既に登録されています');
        }

        profile.apps.push(appData);
        await saveProfiles();
        return true;
    });

    ipcMain.handle('externalApps:remove', async (event, profileRef, appName) => {
        const profile = (typeof profileRef === 'number')
            ? profilesData.profiles.find(p => p.index === profileRef)
            : profilesData.profiles.find(p => p.name === profileRef);
        if (profile && profile.apps) {
            profile.apps = profile.apps.filter(app => app.name !== appName);
            await saveProfiles();
        }
        return true;
    });

    ipcMain.handle('externalApps:getForProfile', async (event, profileRef) => {
        const profile = (typeof profileRef === 'number')
            ? profilesData.profiles.find(p => p.index === profileRef)
            : profilesData.profiles.find(p => p.name === profileRef);
        return profile ? (profile.apps || []) : [];
    });

    // VRChat起動
    ipcMain.handle('vrchat:launchDesktop', async (event, profileRef) => {
        return await launchVRChat(profileRef, false);
    });

    ipcMain.handle('vrchat:launchVR', async (event, profileRef) => {
        return await launchVRChat(profileRef, true);
    });

    ipcMain.handle('vrchat:setPath', async (event, path) => {
        settingsData.launchPath = path;
        await saveSettings();
        return true;
    });

    ipcMain.handle('vrchat:getPath', async () => {
        return settingsData.launchPath;
    });

    // VRChat process state (best-effort on Windows)
    ipcMain.handle('vrchat:isRunning', async () => {
        try {
            if (process.platform !== 'win32') return false;
            const { exec } = require('child_process');
            const { promisify } = require('util');
            const execP = promisify(exec);
            const { stdout } = await execP('tasklist');
            return /VRChat\.exe/i.test(stdout) || /launch\.exe/i.test(stdout);
        } catch {
            return false;
        }
    });

    ipcMain.handle('vrchat:kill', async () => {
        if (process.platform !== 'win32') return false;
        const { exec } = require('child_process');
        exec('taskkill /F /IM VRChat.exe /T');
        exec('taskkill /F /IM launch.exe /T');
        return true;
    });

    // システム操作
    ipcMain.handle('system:selectFile', async (event, options) => {
        const result = await dialog.showOpenDialog(mainWindow, {
            properties: ['openFile'],
            filters: options.filters || [
                { name: 'Executable Files', extensions: ['exe'] },
                { name: 'All Files', extensions: ['*'] }
            ],
            ...options
        });

        return result.canceled ? null : result.filePaths[0];
    });

    ipcMain.handle('system:selectFolder', async (event, options) => {
        const result = await dialog.showOpenDialog(mainWindow, {
            properties: ['openDirectory'],
            ...options
        });

        return result.canceled ? null : result.filePaths[0];
    });

    // Alias to match preload API name
    ipcMain.handle('system:selectDirectory', async (event, options) => {
        const result = await dialog.showOpenDialog(mainWindow, {
            properties: ['openDirectory'],
            ...options
        });
        return result.canceled ? null : result.filePaths[0];
    });

    ipcMain.handle('system:openExternal', async (event, url) => {
        await shell.openExternal(url);
        return true;
    });

    ipcMain.handle('system:quit', async () => {
        app.quit();
    });

    // 設定管理
    ipcMain.handle('settings:get', async (event, key) => {
        try {
            await loadSettings();
            // Backward-compat on reads
            if (key === 'vrchatPath') {
                await loadSettings();
                return settingsData.launchPath || null;
            }
            return settingsData[key] || null;
        } catch (error) {
            console.error('設定取得エラー:', error);
            return null;
        }
    });

    ipcMain.handle('settings:set', async (event, key, value) => {
        try {
            await loadSettings();
            if (key === 'vrchatPath') {
                // Migrate writes to launchPath
                settingsData.launchPath = value;
            } else {
                settingsData[key] = value;
            }
            await saveSettings();
            return true;
        } catch (error) {
            console.error('設定保存エラー:', error);
            throw error;
        }
    });

    ipcMain.handle('settings:getAll', async () => {
        try {
            await loadSettings();
            return settingsData;
        } catch (error) {
            console.error('全設定取得エラー:', error);
            return {};
        }
    });

    // セキュリティ管理
    // Security & credentials handling removed per new spec

    // アプリケーション情報
    ipcMain.handle('app:getVersion', async () => {
        return app.getVersion();
    });

    ipcMain.handle('app:getPlatform', async () => {
        return process.platform;
    });

    // データ管理
    ipcMain.handle('data:export', async () => {
        try {
            // エクスポートロジックは既存のコードを使用
            await loadProfiles();
            const exportData = {
                profiles: profilesData.profiles,
                settings: settingsData
            };

            return exportData;
        } catch (error) {
            console.error('データエクスポートエラー:', error);
            throw error;
        }
    });

    ipcMain.handle('data:import', async (event, data) => {
        try {
            // インポートロジック
            if (data.profiles) {
                profilesData.profiles = data.profiles;
                await saveProfiles();
            }

            if (data.settings) {
                settingsData = { ...settingsData, ...data.settings };
                await saveSettings();
            }

            // No credentials in new spec

            return true;
        } catch (error) {
            console.error('データインポートエラー:', error);
            throw error;
        }
    });

    ipcMain.handle('data:clear', async () => {
        try {
            // データクリア
            profilesData = { profiles: [], currentProfileIndex: null };
            settingsData = { vrchatPath: '', windowBounds: null };
            
            await saveProfiles();
            await saveSettings();
            
            // No credentials to clear
            
            return true;
        } catch (error) {
            console.error('データクリアエラー:', error);
            throw error;
        }
    });

    // ウィンドウ操作
    ipcMain.handle('window:minimize', async () => {
        if (mainWindow) {
            mainWindow.minimize();
        }
    });

    ipcMain.handle('window:maximize', async () => {
        if (mainWindow) {
            if (mainWindow.isMaximized()) {
                mainWindow.unmaximize();
            } else {
                mainWindow.maximize();
            }
        }
    });

    ipcMain.handle('window:close', async () => {
        if (mainWindow) {
            // 閉じるボタンを押した時はタスクバーに最小化
            mainWindow.minimize();
        }
    });

    ipcMain.handle('window:isMaximized', async () => {
        return mainWindow ? mainWindow.isMaximized() : false;
    });

    // セキュリティ関連は廃止（新仕様）

    // 旧: data:exportProfiles / data:importProfiles は廃止
}

// GPU問題を回避するため、ハードウェアアクセラレーションを無効化
app.disableHardwareAcceleration();

// アプリケーションイベント
app.whenReady().then(async () => {
    await Promise.all([
        loadProfiles(),
        loadSettings()
    ]);

    setupIpcHandlers();
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// 開発モード用のホットリロード
if (process.argv.includes('--dev')) {
    try {
        require('electron-reload')(__dirname, {
            electron: path.join(__dirname, 'node_modules', '.bin', 'electron'),
            hardResetMethod: 'exit'
        });
    } catch (error) {
        console.log('electron-reload not available, skipping hot reload');
    }
}