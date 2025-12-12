// navigation.js - Handles screen navigation and routing

// Navigation functions
function showScreen(screenId) {
    // Hide all screens
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });

    // Show the requested screen
    const screen = document.getElementById(screenId);
    if (screen) {
        screen.classList.add('active');
        
        // Dispatch event for screen change
        const event = new CustomEvent('screenChanged', {
            detail: { screenId }
        });
        document.dispatchEvent(event);
    }
}

// Initialize accordion functionality
function initAccordion() {
    // Close all accordion sections by default
    document.querySelectorAll('.accordion-section').forEach(section => {
        section.classList.remove('active');
        const icon = section.querySelector('.accordion-icon');
        if (icon) icon.textContent = '▼';
    });
    
    // Add click handlers to accordion headers
    const accordionHeaders = document.querySelectorAll('.accordion-header');
    accordionHeaders.forEach(header => {
        header.onclick = function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            const section = this.parentElement;
            const icon = this.querySelector('.accordion-icon');
            const isActive = section.classList.contains('active');
            
            console.log('Accordion clicked:', this.textContent.trim(), 'Active:', isActive);
            
            // Toggle this section
            if (isActive) {
                section.classList.remove('active');
                if (icon) icon.textContent = '▼';
            } else {
                section.classList.add('active');
                if (icon) icon.textContent = '▲';
                
                // Load scan rounds data if this is the rounds section
                if (this.textContent && this.textContent.includes('Scan Rounds')) {
                    setTimeout(() => {
                        if (typeof updateScanRoundsList === 'function') {
                            updateScanRoundsList();
                        }
                    }, 100);
                }
            }
        };
    });
}

// Make showScreen available globally
window.showScreen = showScreen;

// Initialize navigation when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('Navigation initialized');
    
    // Setup all navigation handlers
    setupScreenNavigation();
    
    // Initialize accordion
    initAccordion();
    
    // Show initial screen
    showScreen('blank-screen');
});

function setupScreenNavigation() {
    // Blank Screen - tap to reveal keypad
    const blankScreen = document.getElementById('blank-screen');
    if (blankScreen) {
        blankScreen.addEventListener('click', () => {
            showScreen('keypad-screen');
        });
    }

    // Back to keypad button in admin panel
    const backToKeypadBtn = document.getElementById('back-to-keypad');
    if (backToKeypadBtn) {
        backToKeypadBtn.addEventListener('click', () => {
            showScreen('blank-screen');
        });
    }

    // QR Code Screen - tap anywhere to go back to blank screen
    const qrScreen = document.getElementById('qr-screen');
    if (qrScreen) {
        qrScreen.addEventListener('click', () => {
            showScreen('blank-screen');
        });
    }
    
    // Remove any existing QR toggle button
    const keypadScreen = document.getElementById('keypad-screen');
    if (keypadScreen) {
        const existingButton = keypadScreen.querySelector('.qr-toggle-btn');
        if (existingButton) {
            existingButton.remove();
        }
    }
}

// Handle screen changes
document.addEventListener('screenChanged', (e) => {
    const screenId = e.detail.screenId;
    console.log('Screen changed to:', screenId);
    
    // Add any screen-specific initialization here
    if (screenId === 'qr-screen') {
        // Initialize QR code when screen is shown
        const qrContainer = document.getElementById('qrcode');
        if (qrContainer) {
            qrContainer.innerHTML = ''; // Clear previous QR code
        }
    }
    
    // Initialize accordion when admin panel is shown
    if (screenId === 'admin-panel') {
        setTimeout(() => {
            console.log('Initializing accordion for admin panel');
            initAccordion();
        }, 200);
    }
});