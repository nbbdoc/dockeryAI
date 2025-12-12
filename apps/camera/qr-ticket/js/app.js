// app.js - Main application entry point
import { appState } from './state.js';
import { DataManager } from './dataManager.js';
import { QRManager } from './qrManager.js';

// Import localStorage polyfill for Node.js (browser will have this natively)
if (typeof localStorage === 'undefined') {
    global.localStorage = {
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {},
        clear: () => {}
    };
}

// Make appState available globally for backward compatibility
window.appState = appState;

// Initialize the app when the DOM is fully loaded
document.addEventListener('DOMContentLoaded', () => {
    try {
        // Show the initial screen
        window.showScreen('blank-screen');
        
        // Add a test key for demonstration if none exists
        if (Object.keys(window.appState.getKeys()).length === 0) {
            window.appState.addKey('1234', {
                name: 'Test Key',
                description: 'Test key for demonstration purposes',
                createdAt: new Date().toISOString()
            });
            window.appState.addKey('5678', {
                name: 'Another Test Key',
                description: 'Additional test key',
                createdAt: new Date().toISOString()
            });
        }
        
        // Handle screen changes
        document.addEventListener('screenChanged', (e) => {
            const screenId = e.detail.screenId;
            
            // Handle QR code generation when QR screen is shown
            if (screenId === 'qr-screen') {
                const qrContainer = document.getElementById('qrcode');
                if (qrContainer) {
                    // Clear any existing content
                    qrContainer.innerHTML = '';
                    
                    // Use current key or default to test key if none selected
                    const keyToUse = window.appState.currentKey || '1234';
                    const keyData = window.appState.getKey(keyToUse) || {
                        name: 'Test Key',
                        description: 'Test key for demonstration',
                        createdAt: new Date().toISOString()
                    };
                    
                    // Generate QR code with key data
                    try {
                        const qrData = {
                            key: keyToUse,
                            name: keyData.name || 'QR Access',
                            timestamp: new Date().toISOString()
                        };
                        
                        // Ensure the container is visible and has dimensions
                        qrContainer.style.display = 'block';
                        qrContainer.style.width = '250px';
                        qrContainer.style.height = '250px';
                        qrContainer.style.margin = '0 auto';
                        
                        QRManager.generateQRCode('qrcode', qrData, {
                            width: 250,
                            colorDark: '#000000',
                            colorLight: '#ffffff',
                            correctLevel: 'H'
                        });
                        
                    } catch (error) {
                        console.error('Error setting up QR code:', error);
                        window.showToast('Error setting up QR code', 'error');
                    }
                }
            } 
            // Initialize admin panel when shown
            else if (screenId === 'admin-panel') {
                updateKeysList();
                updateScanRoundsList();
                
                // Initialize scanned keys list
                const updateScannedKeysList = () => {
                    const scannedKeysList = document.getElementById('scanned-keys-list');
                    if (!scannedKeysList) return;
                    
                    const scannedKeys = window.appState.getScannedKeys() || [];
                    
                    if (scannedKeys.length === 0) {
                        scannedKeysList.innerHTML = '<p>No keys have been scanned yet.</p>';
                        return;
                    }
                    
                    // Sort by most recent first
                    const sortedKeys = [...scannedKeys].sort((a, b) => 
                        new Date(b.timestamp) - new Date(a.timestamp)
                    );
                    
                    const html = `
                        <div class="scanned-keys-header">
                            <span>Key</span>
                            <span>Round</span>
                            <span>Scanned At</span>
                            <span>Valid</span>
                        </div>
                        ${sortedKeys.map(key => `
                            <div class="scanned-key-item">
                                <span class="key-value">${key.key}</span>
                                <span class="key-round">#${key.scanRound || 0}</span>
                                <span class="scanned-time">${new Date(key.timestamp).toLocaleString()}</span>
                                <span class="key-status ${key.isValid ? 'valid' : 'invalid'}">
                                    ${key.isValid ? '✓' : '✗'}
                                </span>
                            </div>
                        `).join('')}
                    `;
                    
                    scannedKeysList.innerHTML = html;
                };
                
                updateScannedKeysList();
                
                // Initialize admin scanner button
                const adminScanBtn = document.getElementById('admin-scan-btn');
                
                // Set up event listener if element exists
                if (adminScanBtn) {
                    adminScanBtn.onclick = () => {
                        // Use the function from keypad.js
                        if (typeof window.showAdminScannerModal === 'function') {
                            window.showAdminScannerModal();
                        }
                    };
                }
            }
        });
        
        // Initialize admin panel functionality
        const exportBtn = document.getElementById('export-data');
        const importBtn = document.getElementById('import-data');
        const addKeyBtn = document.getElementById('add-key');
        const keysList = document.getElementById('keys-list');
        
        // Export data
        if (exportBtn) {
            exportBtn.addEventListener('click', handleExport);
        }
        
        // Import data
        if (importBtn) {
            importBtn.addEventListener('click', () => {
                // Show import options
                const choice = confirm('Click OK for QR import or Cancel for file import');
                if (choice) {
                    // QR import
                    handleImport(null);
                } else {
                    // File import
                    const fileInput = document.createElement('input');
                    fileInput.type = 'file';
                    fileInput.accept = '.json';
                    fileInput.style.display = 'none';
                    document.body.appendChild(fileInput);
                    
                    fileInput.addEventListener('change', (e) => {
                        const file = e.target.files[0];
                        if (file) {
                            handleImport(file);
                        }
                        document.body.removeChild(fileInput);
                    });
                    
                    fileInput.click();
                }
            });
        }
        
        // Add new key
        if (addKeyBtn) {
            addKeyBtn.addEventListener('click', handleAddKey);
        }
        
        // Clear all data
        const clearDataBtn = document.getElementById('clear-data');
        if (clearDataBtn) {
            clearDataBtn.addEventListener('click', handleClearData);
        }
        
        // Handle key removal through event delegation
        if (keysList) {
            keysList.addEventListener('click', (e) => {
                if (e.target.classList.contains('remove-key')) {
                    const key = e.target.dataset.key;
                    if (key && confirm(`Are you sure you want to remove key ${key}?`)) {
                        window.appState.deleteKey(key);
                        updateKeysList();
                        window.showToast(`Key ${key} removed`, 'success');
                    }
                }
            });
        }
        
        // Function to update the keys list in the admin panel
        function updateKeysList() {
            const keysList = document.getElementById('keys-list');
            if (!keysList) return;
            
            const keys = window.appState.getKeys();
            const adminKey = localStorage.getItem('adminKey') || '9989';
            
            let html = '<h3>Existing Keys</h3>';
            html += '<div class="keys-grid">';
            
            // Add other keys (exclude admin key from regular view)
            Object.entries(keys).forEach(([key, data]) => {
                if (key !== adminKey) {
                    const lastUsed = data.lastUsed ? new Date(data.lastUsed).toLocaleString() : 'Never';
                    const isDisabled = data.disabled === true;
                    const remainingUses = data.remainingUses !== undefined && data.remainingUses !== null ? data.remainingUses : 2;
                    const usesText = remainingUses.toString();
                    
                    html += `
                        <div class="key-item ${isDisabled ? 'disabled' : ''}">
                            <div class="key-info">
                                <span class="key-value">${key}</span>
                                <span class="key-name">${data.name || 'No name'}</span>
                                <span class="key-meta">Used: ${data.usageCount || 0} times</span>
                                <span class="key-meta">Remaining: ${usesText}</span>
                                <span class="key-meta">Last used: ${lastUsed}</span>
                            </div>
                            <span class="key-actions">
                                <div class="uses-controls">
                                    <button class="btn btn-small uses-btn decrement-uses" data-key="${key}" ${remainingUses <= 0 ? 'disabled' : ''}>-</button>
                                    <span class="uses-display">${usesText}</span>
                                    <button class="btn btn-small uses-btn increment-uses" data-key="${key}">+</button>
                                </div>
                                <label class="key-toggle">
                                    <input type="checkbox" class="enable-key-toggle" data-key="${key}" ${!isDisabled ? 'checked' : ''}>
                                    <span class="toggle-slider"></span>
                                </label>
                                <button class="btn btn-small btn-remove remove-key" data-key="${key}">Remove</button>
                            </span>
                        </div>
                    `;
                }
            });
            
            html += '</div>';
            keysList.innerHTML = html;
            
            // Add event listeners for toggle switches
            document.querySelectorAll('.enable-key-toggle').forEach(toggle => {
                toggle.addEventListener('change', (e) => {
                    const key = e.target.dataset.key;
                    const isEnabled = e.target.checked;
                    
                    // Update key disabled status
                    const keyData = window.appState.getKey(key);
                    if (keyData) {
                        window.appState.updateKey(key, {
                            ...keyData,
                            disabled: !isEnabled
                        });
                        
                        // Update the UI
                        const keyItem = e.target.closest('.key-item');
                        if (isEnabled) {
                            keyItem.classList.remove('disabled');
                        } else {
                            keyItem.classList.add('disabled');
                        }
                        
                        window.showToast(`Key ${key} ${isEnabled ? 'enabled' : 'disabled'}`, 'success');
                    }
                });
            });
            
            // Add event listeners for uses controls
            document.querySelectorAll('.increment-uses').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const key = e.target.dataset.key;
                    window.appState.modifyKeyUses(key, 1);
                    updateKeysList();
                    window.showToast(`Added 1 use to key ${key}`, 'success');
                });
            });
            
            document.querySelectorAll('.decrement-uses').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const key = e.target.dataset.key;
                    const keyData = window.appState.getKey(key);
                    if (keyData && keyData.remainingUses > 0) {
                        window.appState.modifyKeyUses(key, -1);
                        updateKeysList();
                        window.showToast(`Removed 1 use from key ${key}`, 'success');
                    }
                });
            });
        }
        
        function handleExport() {
            try {
                // Show QR code export
                const exportContainer = document.getElementById('export-qr-container');
                const exportQrElement = document.getElementById('export-qrcode');
                
                if (exportContainer && exportQrElement) {
                    exportContainer.classList.remove('hidden');
                    
                    // Clear existing QR
                    exportQrElement.innerHTML = '';
                    
                    // Generate QR with all data
                    const exportData = DataManager.exportDataAsQR();
                    
                    // Use QRManager to generate the QR code
                    if (window.QRManager) {
                        window.QRManager.generateQRCode('export-qrcode', exportData, {
                            width: 300,
                            colorDark: '#000000',
                            colorLight: '#ffffff',
                            correctLevel: 'H'
                        }).then(() => {
                            window.showToast('QR code generated successfully', 'success');
                        }).catch(error => {
                            console.error('QR generation error:', error);
                            window.showToast('Error generating QR code', 'error');
                        });
                    }
                } else {
                    // Fallback to file export
                    DataManager.exportData();
                    window.showToast('Data exported successfully', 'success');
                }
            } catch (error) {
                console.error('Export error:', error);
                window.showToast('Error exporting data', 'error');
            }
        }
        
        function handleImport(file) {
            if (file) {
                // File import
                DataManager.importData(file)
                    .then(() => {
                        window.showToast('Data imported successfully', 'success');
                        // Refresh the app state
                        window.appState = new AppState();
                        updateKeysList();
                    })
                    .catch(error => {
                        console.error('Import error:', error);
                        window.showToast(`Import failed: ${error}`, 'error');
                    });
            } else {
                // QR import - show scanner
                showImportScanner();
            }
        }
        
        function showImportScanner() {
            // Create a simple modal for QR import
            const modal = document.createElement('div');
            modal.className = 'modal';
            modal.innerHTML = `
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>Import Data from QR</h3>
                        <button class="close-btn">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div class="scanner-container">
                            <video id="import-scanner-video" width="100%" playsinline></video>
                            <div id="import-scan-result" class="scan-result" style="display: none;"></div>
                        </div>
                    </div>
                </div>
            `;
            
            document.body.appendChild(modal);
            
            const video = document.getElementById('import-scanner-video');
            const closeBtn = modal.querySelector('.close-btn');
            const scanResult = document.getElementById('import-scan-result');
            
            // Start scanning
            startImportScanning(video, scanResult, modal);
            
            // Close modal handlers
            closeBtn.onclick = () => {
                stopImportScanning(video);
                document.body.removeChild(modal);
            };
        }
        
        function startImportScanning(videoElement, scanResult, modal) {
            if (!navigator.mediaDevices) {
                console.error('Camera access not supported');
                return;
            }

            navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
                .then((stream) => {
                    videoElement.srcObject = stream;
                    videoElement.setAttribute('playsinline', true);
                    videoElement.play();

                    const canvasElement = document.createElement('canvas');
                    const canvas = canvasElement.getContext('2d', { willReadFrequently: true });
                    
                    function tick() {
                        if (videoElement.readyState === videoElement.HAVE_ENOUGH_DATA) {
                            canvasElement.height = videoElement.videoHeight;
                            canvasElement.width = videoElement.videoWidth;
                            canvas.drawImage(videoElement, 0, 0, canvasElement.width, canvasElement.height);
                            
                            const imageData = canvas.getImageData(0, 0, canvasElement.width, canvasElement.height);
                            const code = jsQR(imageData.data, imageData.width, imageData.height, {
                                inversionAttempts: 'dontInvert',
                            });
                            
                            if (code) {
                                try {
                                    const data = JSON.parse(code.data);
                                    
                                    // Check if this looks like our export data
                                    if (data.keys && data.adminKey) {
                                        scanResult.textContent = 'Valid backup QR found - Importing...';
                                        scanResult.className = 'scan-result success';
                                        scanResult.style.display = 'block';
                                        
                                        // Import the data
                                        DataManager.importDataFromQR(data)
                                            .then(() => {
                                                window.showToast('Data imported successfully from QR', 'success');
                                                window.appState = new AppState();
                                                updateKeysList();
                                                
                                                // Close modal after a short delay
                                                setTimeout(() => {
                                                    stopImportScanning(videoElement);
                                                    document.body.removeChild(modal);
                                                }, 1500);
                                            })
                                            .catch(error => {
                                                console.error('Import error:', error);
                                                scanResult.textContent = `Import failed: ${error}`;
                                                scanResult.className = 'scan-result error';
                                            });
                                    } else {
                                        scanResult.textContent = 'Not a valid backup QR code';
                                        scanResult.className = 'scan-result error';
                                        scanResult.style.display = 'block';
                                        
                                        setTimeout(() => {
                                            scanResult.style.display = 'none';
                                        }, 2000);
                                    }
                                    
                                } catch (e) {
                                    scanResult.textContent = 'Invalid QR code format';
                                    scanResult.className = 'scan-result error';
                                    scanResult.style.display = 'block';
                                    
                                    setTimeout(() => {
                                        scanResult.style.display = 'none';
                                    }, 2000);
                                }
                            }
                        }
                        requestAnimationFrame(tick);
                    }
                    
                    tick();
                })
                .catch((err) => {
                    console.error('Error accessing camera:', err);
                    scanResult.textContent = `Error: ${err.message}`;
                    scanResult.className = 'scan-result error';
                    scanResult.style.display = 'block';
                });
        }
        
        function stopImportScanning(videoElement) {
            if (videoElement.srcObject) {
                const tracks = videoElement.srcObject.getTracks();
                tracks.forEach(track => track.stop());
                videoElement.srcObject = null;
            }
        }
        
        function handleAddKey() {
            // Generate a random 4-digit key
            const newKey = Math.floor(1000 + Math.random() * 9000).toString();
            
            // Add the new key with default 2 uses
            window.appState.addKey(newKey, {
                name: `Key ${newKey}`,
                description: 'Generated key',
                createdAt: new Date().toISOString()
            });
            
            // Update the keys list
            updateKeysList();
            
            // Show success message
            window.showToast(`New key added: ${newKey} (2 uses)`, 'success');
        }
        
        function handleClearData() {
            if (confirm('Are you sure you want to clear ALL data? This will delete all keys, scan history, and reset everything. This action cannot be undone!')) {
                // Clear all localStorage data
                localStorage.clear();
                
                // Reinitialize with default admin key
                localStorage.setItem('adminKey', '9989');
                localStorage.setItem('keys', JSON.stringify({}));
                localStorage.setItem('scannedKeys', JSON.stringify([]));
                localStorage.setItem('currentScanRound', '0');
                
                // Show success message
                window.showToast('All data cleared successfully', 'success');
                
                // Refresh the app state
                setTimeout(() => {
                    location.reload();
                }, 1000);
            } else {
                window.showToast('Data clear cancelled', 'info');
            }
        }
        
        function updateScanRoundsList() {
            const scanRoundsList = document.getElementById('scan-rounds-list');
            if (!scanRoundsList) return;
            
            const rounds = window.appState.getScanRoundsSummary();
            
            if (rounds.length === 0) {
                scanRoundsList.innerHTML = '<p>No scan rounds recorded yet.</p>';
                return;
            }
            
            const html = rounds.map((round, index) => `
                <div class="scan-round-item" data-round="${round.roundNumber}">
                    <div class="scan-round-header" onclick="toggleRoundContent(${round.roundNumber})">
                        <div class="scan-round-title">Round #${round.roundNumber}</div>
                        <div class="scan-round-time">
                            ${new Date(round.startTime).toLocaleString()}
                        </div>
                    </div>
                    <div class="scan-round-content" id="round-content-${round.roundNumber}">
                        <div class="scan-round-stats">
                            <div class="stat-item">
                                <div class="stat-value">${round.totalScans}</div>
                                <div class="stat-label">Total Scans</div>
                            </div>
                            <div class="stat-item">
                                <div class="stat-value">${round.uniqueKeys}</div>
                                <div class="stat-label">Unique Keys</div>
                            </div>
                            <div class="stat-item">
                                <div class="stat-value">${round.validKeys.length}</div>
                                <div class="stat-label">Valid Keys</div>
                            </div>
                            <div class="stat-item">
                                <div class="stat-value">${round.invalidKeys.length}</div>
                                <div class="stat-label">Invalid Keys</div>
                            </div>
                        </div>
                        <div class="scan-round-keys">
                            ${round.validKeys.length > 0 ? `
                                <div class="keys-section">
                                    <div class="keys-section-title">Valid Keys (${round.validKeys.length}):</div>
                                    <div class="key-chips">
                                        ${round.validKeys.map(key => `<span class="key-chip valid">${key}</span>`).join('')}
                                    </div>
                                </div>
                            ` : ''}
                            ${round.invalidKeys.length > 0 ? `
                                <div class="keys-section">
                                    <div class="keys-section-title">Invalid Keys (${round.invalidKeys.length}):</div>
                                    <div class="key-chips">
                                        ${round.invalidKeys.map(key => `<span class="key-chip invalid">${key}</span>`).join('')}
                                    </div>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                </div>
            `).join('');
            
            scanRoundsList.innerHTML = html;
        }
        
        // Global function to toggle round content
        window.toggleRoundContent = function(roundNumber) {
            const content = document.getElementById(`round-content-${roundNumber}`);
            const item = document.querySelector(`[data-round="${roundNumber}"]`);
            
            if (content.style.display === 'block') {
                content.style.display = 'none';
                item.classList.remove('active');
            } else {
                // Close all other rounds
                document.querySelectorAll('.scan-round-content').forEach(c => {
                    c.style.display = 'none';
                });
                document.querySelectorAll('.scan-round-item').forEach(i => {
                    i.classList.remove('active');
                });
                
                // Open this round
                content.style.display = 'block';
                item.classList.add('active');
            }
        };
        
        console.log('App initialized successfully');
    } catch (error) {
        console.error('Error initializing app:', error);
        alert('An error occurred while initializing the application. Please check the console for details.');
    }
});

// Custom event for screen changes
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    
    const screen = document.getElementById(screenId);
    if (screen) {
        screen.classList.add('active');
        // Dispatch custom event
        document.dispatchEvent(new CustomEvent('screenChanged', {
            detail: { screenId }
        }));
    }
}

// Make showScreen available globally
window.showScreen = showScreen;

// Toast notification function
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    if (!toast) return;
    
    toast.textContent = message;
    toast.className = `toast ${type}`;
    toast.classList.remove('hidden');
    
    setTimeout(() => {
        toast.classList.add('hidden');
    }, 3000);
}

// Make showToast available globally
window.showToast = showToast;