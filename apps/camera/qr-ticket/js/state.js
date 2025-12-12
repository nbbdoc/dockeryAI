// State management for the application
export class AppState {
    constructor() {
        // Initialize with default admin key if not exists
        if (!localStorage.getItem('adminKey')) {
            localStorage.setItem('adminKey', '9989');
        }
        
        // Initialize keys storage if not exists
        if (!localStorage.getItem('keys')) {
            localStorage.setItem('keys', JSON.stringify({}));
        }
        
        this.currentInput = '';
        this.currentScreen = 'blank';
        this.currentKey = null;
    }

    // Key management
    addKey(key, data = {}) {
        const defaultUses = data.maxUses !== undefined ? data.maxUses : 2;
        const keys = this.getKeys();
        keys[key] = {
            ...data,
            createdAt: new Date().toISOString(),
            lastUsed: null,
            usageCount: 0,
            maxUses: defaultUses,
            remainingUses: defaultUses
        };
        this.saveKeys(keys);
        return keys[key];
    }

    getKey(key) {
        const keys = this.getKeys();
        return keys[key] || null;
    }

    updateKey(key, updates) {
        const keys = this.getKeys();
        if (keys[key]) {
            keys[key] = { ...keys[key], ...updates };
            this.saveKeys(keys);
            return true;
        }
        return false;
    }

    deleteKey(key) {
        const keys = this.getKeys();
        if (keys[key]) {
            delete keys[key];
            this.saveKeys(keys);
            return true;
        }
        return false;
    }

    getKeys() {
        return JSON.parse(localStorage.getItem('keys') || '{}');
    }

    saveKeys(keys) {
        localStorage.setItem('keys', JSON.stringify(keys));
    }

    // Input handling
    addToInput(value) {
        if (this.currentInput.length >= 10) {
            this.currentInput = ''; // Reset if too long
        }
        this.currentInput += value;
        this.checkForMatch();
    }

    clearInput() {
        this.currentInput = '';
    }

    checkForMatch() {
        // Check for admin key
        if (this.currentInput === localStorage.getItem('adminKey')) {
            this.currentKey = this.currentInput;
            this.navigateTo('admin');
            this.clearInput();
            return true;
        }

        // Check for valid key
        const keys = this.getKeys();
        if (keys[this.currentInput]) {
            this.currentKey = this.currentInput;
            this.recordKeyUsage(this.currentInput);
            this.navigateTo('qr');
            this.clearInput();
            return true;
        }

        return false;
    }

    recordKeyUsage(key) {
        const keys = this.getKeys();
        if (keys[key]) {
            // Check if key has remaining uses
            if (keys[key].remainingUses !== -1 && keys[key].remainingUses <= 0) {
                // Record invalid scan due to no remaining uses
                this.recordKeyScan(key, false);
                return false;
            }
            
            keys[key].lastUsed = new Date().toISOString();
            keys[key].usageCount = (keys[key].usageCount || 0) + 1;
            
            // Decrease remaining uses
            keys[key].remainingUses--;
            
            // Auto-disable if no remaining uses
            if (keys[key].remainingUses <= 0) {
                keys[key].disabled = true;
            }
            
            this.saveKeys(keys);
            
            // Record the scan in scanned keys history
            this.recordKeyScan(key, true);
            return true;
        } else {
            // Record invalid key scan
            this.recordKeyScan(key, false);
        }
        return false;
    }
    
    // Modify key remaining uses
    modifyKeyUses(key, delta) {
        const keys = this.getKeys();
        if (keys[key]) {
            const currentUses = keys[key].remainingUses || 2;
            const newUses = Math.max(0, currentUses + delta);
            
            keys[key].remainingUses = newUses;
            
            // Auto-enable if uses are added back
            if (newUses > 0) {
                keys[key].disabled = false;
            }
            
            // Auto-disable if uses reach 0
            if (newUses === 0) {
                keys[key].disabled = true;
            }
            
            this.saveKeys(keys);
            return true;
        }
        return false;
    }
    
    // Record a key scan (both valid and invalid)
    recordKeyScan(key, isValid, scanRound = null) {
        const scanRecord = {
            key,
            isValid,
            timestamp: new Date().toISOString(),
            scanRound: scanRound || this.getCurrentScanRound()
        };
        
        // Get existing scans or initialize empty array
        const scans = JSON.parse(localStorage.getItem('scannedKeys') || '[]');
        
        // Add new scan and keep only the last 500 scans
        const updatedScans = [scanRecord, ...scans].slice(0, 500);
        
        // Save back to localStorage
        localStorage.setItem('scannedKeys', JSON.stringify(updatedScans));
    }
    
    // Get current scan round number
    getCurrentScanRound() {
        let currentRound = parseInt(localStorage.getItem('currentScanRound') || '0');
        const lastScanTime = localStorage.getItem('lastScanTime');
        const now = Date.now();
        
        // If it's been more than 30 minutes since last scan, start new round
        if (!lastScanTime || (now - parseInt(lastScanTime)) > 30 * 60 * 1000) {
            currentRound++;
            localStorage.setItem('currentScanRound', currentRound.toString());
        }
        
        localStorage.setItem('lastScanTime', now.toString());
        return currentRound;
    }
    
    // Start new scan round manually
    startNewScanRound() {
        const currentRound = parseInt(localStorage.getItem('currentScanRound') || '0') + 1;
        localStorage.setItem('currentScanRound', currentRound.toString());
        localStorage.setItem('lastScanTime', Date.now().toString());
        console.log('New scan round started:', currentRound);
        return currentRound;
    }
    
    // Get scan rounds summary
    getScanRoundsSummary() {
        const scans = this.getScannedKeys();
        const rounds = {};
        
        scans.forEach(scan => {
            const round = scan.scanRound || 0;
            if (!rounds[round]) {
                rounds[round] = {
                    roundNumber: round,
                    scans: [],
                    validKeys: new Set(),
                    invalidKeys: new Set(),
                    startTime: scan.timestamp,
                    endTime: scan.timestamp
                };
            }
            
            rounds[round].scans.push(scan);
            if (scan.isValid) {
                rounds[round].validKeys.add(scan.key);
            } else {
                rounds[round].invalidKeys.add(scan.key);
            }
            
            // Update time range
            if (new Date(scan.timestamp) < new Date(rounds[round].startTime)) {
                rounds[round].startTime = scan.timestamp;
            }
            if (new Date(scan.timestamp) > new Date(rounds[round].endTime)) {
                rounds[round].endTime = scan.timestamp;
            }
        });
        
        // Convert sets to arrays and sort by round number (newest first)
        return Object.values(rounds)
            .map(round => ({
                ...round,
                validKeys: Array.from(round.validKeys),
                invalidKeys: Array.from(round.invalidKeys),
                totalScans: round.scans.length,
                uniqueKeys: round.validKeys.size + round.invalidKeys.size
            }))
            .sort((a, b) => b.roundNumber - a.roundNumber);
    }
    
    // Get all scanned keys (both valid and invalid)
    getScannedKeys() {
        return JSON.parse(localStorage.getItem('scannedKeys') || '[]');
    }

    // Navigation
    navigateTo(screen) {
        this.currentScreen = screen;
        this.updateUI();
    }

    updateUI() {
        // Hide all screens
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });

        // Show current screen
        const screenMap = {
            'blank': 'blank-screen',
            'keypad': 'keypad-screen',
            'qr': 'qr-screen',
            'logo': 'logo-screen',
            'admin': 'admin-panel'
        };

        const currentScreen = document.getElementById(screenMap[this.currentScreen]);
        if (currentScreen) {
            currentScreen.classList.add('active');
        }
    }

    // Data import/export
    exportData() {
        const data = {
            keys: this.getKeys(),
            adminKey: localStorage.getItem('adminKey'),
            exportedAt: new Date().toISOString()
        };
        return JSON.stringify(data);
    }

    importData(dataString) {
        try {
            const data = JSON.parse(dataString);
            
            if (data.keys) {
                this.saveKeys(data.keys);
            }
            
            if (data.adminKey) {
                localStorage.setItem('adminKey', data.adminKey);
            }
            
            return true;
        } catch (e) {
            console.error('Failed to import data:', e);
            return false;
        }
    }
}

// Create and export a singleton instance
export const appState = new AppState();

export default appState;

// Initialize UI on load
document.addEventListener('DOMContentLoaded', () => {
    appState.updateUI();
});