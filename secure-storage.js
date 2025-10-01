const keytar = require('keytar');

const SERVICE_NAME = 'VRChatLauncher';

/**
 * セキュアストレージモジュール - keytarを使用した認証情報の安全な保存・取得
 */
class SecureStorage {
    /**
     * プロファイルの認証情報を保存
     * @param {string} profileName プロファイル名
     * @param {string} username ユーザー名
     * @param {string} password パスワード
     */
    static async saveProfile(profileName, username, password) {
        try {
            await keytar.setPassword(SERVICE_NAME, `${profileName}:username`, username);
            await keytar.setPassword(SERVICE_NAME, `${profileName}:password`, password);
            console.log(`Profile ${profileName} credentials saved securely`);
            return true;
        } catch (error) {
            console.error(`Failed to save profile ${profileName}:`, error);
            return false;
        }
    }

    /**
     * プロファイルの認証情報を取得
     * @param {string} profileName プロファイル名
     * @returns {Object|null} {username, password} または null
     */
    static async getProfile(profileName) {
        try {
            const username = await keytar.getPassword(SERVICE_NAME, `${profileName}:username`);
            const password = await keytar.getPassword(SERVICE_NAME, `${profileName}:password`);
            
            if (username && password) {
                return { username, password };
            }
            return null;
        } catch (error) {
            console.error(`Failed to get profile ${profileName}:`, error);
            return null;
        }
    }

    /**
     * プロファイルの認証情報を削除
     * @param {string} profileName プロファイル名
     */
    static async deleteProfile(profileName) {
        try {
            await keytar.deletePassword(SERVICE_NAME, `${profileName}:username`);
            await keytar.deletePassword(SERVICE_NAME, `${profileName}:password`);
            console.log(`Profile ${profileName} credentials deleted`);
            return true;
        } catch (error) {
            console.error(`Failed to delete profile ${profileName}:`, error);
            return false;
        }
    }

    /**
     * 保存されているプロファイル名の一覧を取得
     * @returns {Array<string>} プロファイル名の配列
     */
    static async listProfiles() {
        try {
            const credentials = await keytar.findCredentials(SERVICE_NAME);
            const profileNames = new Set();
            
            credentials.forEach(cred => {
                const match = cred.account.match(/^(.+):(username|password)$/);
                if (match) {
                    profileNames.add(match[1]);
                }
            });
            
            return Array.from(profileNames);
        } catch (error) {
            console.error('Failed to list profiles:', error);
            return [];
        }
    }

    /**
     * keytarが利用可能かチェック
     * @returns {boolean} 利用可能な場合true
     */
    static async isAvailable() {
        try {
            // テスト用の保存・取得・削除を行う
            const testKey = 'test-key';
            const testValue = 'test-value';
            
            await keytar.setPassword(SERVICE_NAME, testKey, testValue);
            const retrieved = await keytar.getPassword(SERVICE_NAME, testKey);
            await keytar.deletePassword(SERVICE_NAME, testKey);
            
            return retrieved === testValue;
        } catch (error) {
            console.error('Keytar not available:', error);
            return false;
        }
    }
}

module.exports = SecureStorage;