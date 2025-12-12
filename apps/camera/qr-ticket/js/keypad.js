// keypad.js
document.addEventListener('DOMContentLoaded', () => {
    // Wait a bit for app to initialize
    setTimeout(() => {
        console.log('Keypad initializing...');
        
        // Timeout to prevent scanner from going haywire
        let isScanning = false;
        
        // Track used keys in current scanner session
        let usedKeysInSession = new Set();
        

        
        // Check if appState is available
        if (!window.appState) {
            console.error('appState not available!');
            return;
        }
        
        const keypadButtons = document.querySelectorAll('.keypad-btn');
        console.log('Found keypad buttons:', keypadButtons.length);
        
        if (keypadButtons.length === 0) {
            console.error('No keypad buttons found!');
            return;
        }
        
        console.log('appState is ready, setting up keypad...');
        
        let inputTimeout = null;
        
        keypadButtons.forEach((button, index) => {
            console.log(`Setting up button ${index}:`, button.getAttribute('data-key'));
            
            // Handle both click and touch events for mobile compatibility
            const handleKeyPress = (e) => {
                e.preventDefault();
                const key = button.getAttribute('data-key');
                if (!key) return;

                // Clear any existing timeout
                if (inputTimeout) {
                    clearTimeout(inputTimeout);
                }

                // Add the key to current input
                if (!window.appState.currentInput) {
                    window.appState.currentInput = '';
                }
                
                window.appState.currentInput += key;
                console.log('Current input:', window.appState.currentInput);
                
                // Visual feedback
                button.classList.add('active');
                setTimeout(() => {
                    button.classList.remove('active');
                }, 150);
                
                // If we have 4 digits, process the key
                if (window.appState.currentInput.length === 4) {
                    console.log('Processing key:', window.appState.currentInput);
                    processKey(window.appState.currentInput);
                    window.appState.currentInput = ''; // Reset input
                } else {
                    // Set timeout to clear input if no more presses
                    inputTimeout = setTimeout(() => {
                        window.appState.currentInput = '';
                        console.log('Input cleared due to timeout');
                    }, 1400);
                }
            };

            // Add event listeners for better mobile support
            button.addEventListener('click', handleKeyPress);
            button.addEventListener('touchend', handleKeyPress);
        });
        
        console.log('Keypad initialized successfully');
        
        // Global admin scanner function
        window.showAdminScannerModal = function() {
            console.log('Opening admin scanner modal');
            const modal = document.getElementById('admin-scanner-modal');
            const video = document.getElementById('admin-scanner-video');
            const scanResult = document.getElementById('admin-scan-result');
            
            if (!modal || !video || !scanResult) {
                console.error('Admin scanner elements not found');
                return;
            }
            
            // Clear session tracking when opening scanner
            usedKeysInSession.clear();
            
            // Start new scan round when opening admin scanner
            window.appState.startNewScanRound();
            
            modal.classList.remove('hidden');
            scanResult.style.display = 'none';
            
            // Small delay to ensure modal is visible before starting camera
            setTimeout(() => {
                startAdminScanning(video, scanResult);
            }, 100);
            
            // Tap to close on modal
            modal.onclick = () => {
                stopAdminScanning(video);
                modal.classList.add('hidden');
                showScreen('blank-screen');
            };
        };
        
        function startAdminScanning(videoElement, scanResult) {
            if (!navigator.mediaDevices) {
                console.error('Camera access not supported');
                scanResult.textContent = 'Camera not supported';
                scanResult.className = 'scan-result error';
                scanResult.style.display = 'block';
                return;
            }

            console.log('Starting admin scanner');

            // Mobile-friendly video constraints
            const videoConstraints = {
                video: {
                    facingMode: 'environment',
                    width: { ideal: 640 },
                    height: { ideal: 480 }
                }
            };

            navigator.mediaDevices.getUserMedia(videoConstraints)
                .then((stream) => {
                    videoElement.srcObject = stream;
                    videoElement.setAttribute('playsinline', true);
                    videoElement.setAttribute('muted', true);
                    
                    // Ensure video plays on mobile
                    videoElement.play().then(() => {
                        console.log('Video playing successfully');
                    }).catch((error) => {
                        console.error('Video play failed:', error);
                        scanResult.textContent = 'Video play failed';
                        scanResult.className = 'scan-result error';
                        scanResult.style.display = 'block';
                    });

                    const canvasElement = document.createElement('canvas');
                    const canvas = canvasElement.getContext('2d', { willReadFrequently: true });
                    
                    function tick() {
                        if (videoElement.readyState === videoElement.HAVE_ENOUGH_DATA && videoElement.videoWidth > 0) {
                            canvasElement.height = videoElement.videoHeight;
                            canvasElement.width = videoElement.videoWidth;
                            canvas.drawImage(videoElement, 0, 0, canvasElement.width, canvasElement.height);
                            
                            const imageData = canvas.getImageData(0, 0, canvasElement.width, canvasElement.height);
                            const code = jsQR(imageData.data, imageData.width, imageData.height, {
                                inversionAttempts: 'dontInvert',
                            });
                            
                            if (code && code.data && code.data.trim() !== '' && !isScanning) {
                                // Set scanning flag
                                isScanning = true;
                                
                                try {
                                    const data = JSON.parse(code.data);
                                    const key = data.key || code.data;
                                    
                                    // Validate key format - should be numeric and reasonable length
                                    if (!key || typeof key !== 'string' || !/^\d+$/.test(key.trim()) || key.trim().length < 3 || key.trim().length > 10) {
                                        return; // Ignore invalid QR codes
                                    }
                                    
                                    const cleanKey = key.trim();
                                    
                                    // Check if key is valid and has remaining uses
                                    const keys = window.appState.getKeys();
                                    const keyData = keys[cleanKey];
                                    let isValid = !!keyData;
                                    let statusText = '';
                                    
                                    // Check if already used in this session FIRST
                                    if (usedKeysInSession.has(cleanKey)) {
                                        statusText = 'Valid (already used this session)';
                                    } else if (isValid) {
                                        // Check if key is disabled
                                        if (keyData.disabled === true) {
                                            isValid = false;
                                            statusText = 'Disabled';
                                        } else if (keyData.remainingUses <= 0) {
                                            statusText = 'Valid (no uses left)';
                                        } else {
                                            statusText = 'Valid';
                                        }
                                    } else {
                                        statusText = 'Invalid';
                                    }
                                    
                                    // Show result briefly
                                    scanResult.textContent = `Scanned: ${cleanKey} (${statusText})`;
                                    scanResult.className = `scan-result ${isValid ? 'success' : 'error'}`;
                                    scanResult.style.display = 'block';
                                    
                                    // Hide result quickly to not block scanning
                                    setTimeout(() => {
                                        scanResult.style.display = 'none';
                                    }, 200);
                                    
                                    // Play sound
                                    const beepSound = document.getElementById('beep-sound');
                                    const errorSound = document.getElementById('error-sound');
                                    
                                    if (isValid) {
                                        beepSound.currentTime = 0;
                                        beepSound.play().catch(e => console.log('Audio play failed:', e));
                                    } else {
                                        errorSound.currentTime = 0;
                                        errorSound.play().catch(e => console.log('Audio play failed:', e));
                                    }
                                    
                                    // Record the scan with round info
                                    const scanRound = window.appState.getCurrentScanRound();
                                    window.appState.recordKeyScan(cleanKey, isValid, scanRound);
                                    
                                    // If valid, decrement usage only once per scanner session
                                    if (isValid && keyData && !usedKeysInSession.has(cleanKey)) {
                                        // First time using this key in session - get fresh key data
                                        const freshKeyData = window.appState.getKey(cleanKey);
                                        if (freshKeyData && freshKeyData.remainingUses > 0) {
                                            window.appState.recordKeyUsage(cleanKey);
                                            usedKeysInSession.add(cleanKey); // Mark as used in this session
                                        }
                                    }
                                    
                                    // Reset scanning flag after timeout
                                    setTimeout(() => {
                                        isScanning = false;
                                    }, 500);
                                } catch (e) {
                                    // Not a valid JSON, treat as raw key
                                    const rawKey = code.data.trim();
                                    
                                    // Validate key format - should be numeric and reasonable length
                                    if (!rawKey || !/^\d+$/.test(rawKey) || rawKey.length < 3 || rawKey.length > 10) {
                                        return; // Ignore invalid QR codes
                                    }
                                    
                                    // Check if key is valid and has remaining uses
                                    const keys = window.appState.getKeys();
                                    const keyData = keys[rawKey];
                                    let isValid = !!keyData;
                                    let statusText = '';
                                    
                                    // Check if already used in this session FIRST
                                    if (usedKeysInSession.has(rawKey)) {
                                        statusText = 'Valid (already used this session)';
                                    } else if (isValid) {
                                        // Check if key is disabled
                                        if (keyData.disabled === true) {
                                            isValid = false;
                                            statusText = 'Disabled';
                                        } else if (keyData.remainingUses <= 0) {
                                            statusText = 'Valid (no uses left)';
                                        } else {
                                            statusText = 'Valid';
                                        }
                                    } else {
                                        statusText = 'Invalid';
                                    }
                                    
                                    // Show result
                                    scanResult.textContent = `Scanned: ${rawKey} (${statusText})`;
                                    scanResult.className = `scan-result ${isValid ? 'success' : 'error'}`;
                                    scanResult.style.display = 'block';
                                    
                                    // Play sound
                                    const beepSound = document.getElementById('beep-sound');
                                    const errorSound = document.getElementById('error-sound');
                                    
                                    if (isValid) {
                                        beepSound.currentTime = 0;
                                        beepSound.play().catch(e => console.log('Audio play failed:', e));
                                    } else {
                                        errorSound.currentTime = 0;
                                        errorSound.play().catch(e => console.log('Audio play failed:', e));
                                    }
                                    
                                    // Record the scan
                                    const scanRound = window.appState.getCurrentScanRound();
                                    window.appState.recordKeyScan(rawKey, isValid, scanRound);
                                    
                                    // If valid, decrement usage only once per scanner session
                                    if (isValid && keyData && !usedKeysInSession.has(rawKey)) {
                                        // First time using this key in session - get fresh key data
                                        const freshKeyData = window.appState.getKey(rawKey);
                                        if (freshKeyData && freshKeyData.remainingUses > 0) {
                                            window.appState.recordKeyUsage(rawKey);
                                            usedKeysInSession.add(rawKey); // Mark as used in this session
                                        }
                                    }
                                    
                                }
                            }
                        }
                        requestAnimationFrame(tick);
                    }
                    
                    tick();
                })
                .catch((err) => {
                    console.error('Error accessing camera:', err);
                    let errorMessage = 'Camera access denied';
                    if (err.name === 'NotAllowedError') {
                        errorMessage = 'Camera permission denied';
                    } else if (err.name === 'NotFoundError') {
                        errorMessage = 'No camera found';
                    } else if (err.name === 'NotReadableError') {
                        errorMessage = 'Camera in use';
                    } else if (err.message) {
                        errorMessage = err.message;
                    }
                    scanResult.textContent = `Error: ${errorMessage}`;
                    scanResult.className = 'scan-result error';
                    scanResult.style.display = 'block';
                });
        }
        
        function stopAdminScanning(videoElement) {
            console.log('Stopping admin scanner');
            if (videoElement.srcObject) {
                const tracks = videoElement.srcObject.getTracks();
                tracks.forEach(track => track.stop());
                videoElement.srcObject = null;
            }
        }
        
        function processKey(key) {
            console.log('Processing key:', key);
            
            // Check if it's the admin key
            const adminKey = localStorage.getItem('adminKey');
            console.log('Admin key:', adminKey);
            
            if (key === adminKey) {
                console.log('Admin key entered, showing admin panel');
                // Show admin panel
                window.showScreen('admin-panel');
                return;
            }

            // Check if it's the admin scanner code
            if (key === '8888') {
                console.log('Admin scanner code entered, opening scanner');
                // Show admin scanner modal
                if (typeof window.showAdminScannerModal === 'function') {
                    window.showAdminScannerModal();
                }
                return;
            }

            // Check if key exists in the system
            const keyData = window.appState.getKey(key);
            if (keyData) {
                // Check if key is enabled
                if (keyData.disabled === true) {
                    window.showToast('Key is disabled', 'error');
                    return;
                }
                
                // Check if key has remaining uses
                if (keyData.remainingUses <= 0) {
                    window.showToast('No remaining uses', 'error');
                    return;
                }
                
                // Store the current key in appState for QR generation
                window.appState.currentKey = key;
                
                // Use recordKeyUsage which handles remaining uses
                const success = window.appState.recordKeyUsage(key);
                
                if (success) {
                    // Show QR code screen
                    window.showScreen('qr-screen');
                } else {
                    window.showToast('Key usage failed', 'error');
                }
            } else {
                // Show error message
                window.showToast('Invalid key', 'error');
            }
        }
    }, 500); // Wait 500ms for appState to be ready
});
