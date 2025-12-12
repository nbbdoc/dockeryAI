POS.lockSystem = function() {
  this.state.lockInput = '';
  this.state.lockScreenState = 'locked';
  const lockScreen = document.getElementById('lockScreen');
  const lockIcon = lockScreen.querySelector('.lock-icon');
  
  // Create animated SVG lock icon if not exists
  if (!lockIcon.querySelector('svg')) {
    lockIcon.innerHTML = `
      <svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="lockGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <animate attributeName="x1" values="0%;100%;0%" dur="4s" repeatCount="indefinite" />
            <animate attributeName="y1" values="0%;100%;0%" dur="4s" repeatCount="indefinite" />
            <stop offset="0%" style="stop-color:#667eea;stop-opacity:1">
              <animate attributeName="stop-color" values="#667eea;#764ba2;#f093fb;#667eea" dur="6s" repeatCount="indefinite" />
            </stop>
            <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1">
              <animate attributeName="stop-color" values="#764ba2;#f093fb;#667eea;#764ba2" dur="6s" repeatCount="indefinite" />
            </stop>
          </linearGradient>
          
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge>
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>
        
        <!-- Lock body -->
        <rect x="35" y="55" width="50" height="45" rx="5" 
              fill="none" stroke="url(#lockGradient)" stroke-width="4" filter="url(#glow)">
          <animate attributeName="opacity" values="0.7;1;0.7" dur="2s" repeatCount="indefinite" />
        </rect>
        
        <!-- Lock shackle -->
        <path d="M 45 55 L 45 35 Q 45 20, 60 20 Q 75 20, 75 35 L 75 55" 
              fill="none" stroke="url(#lockGradient)" stroke-width="4" filter="url(#glow)">
          <animate attributeName="opacity" values="0.7;1;0.7" dur="2s" repeatCount="indefinite" begin="0.3s" />
        </path>
        
        <!-- Keyhole -->
        <circle cx="60" cy="72" r="6" fill="url(#lockGradient)" filter="url(#glow)">
          <animate attributeName="r" values="6;7;6" dur="2s" repeatCount="indefinite" />
        </circle>
        <rect x="57" y="72" width="6" height="12" rx="1" fill="url(#lockGradient)" filter="url(#glow)">
          <animate attributeName="opacity" values="0.8;1;0.8" dur="2s" repeatCount="indefinite" />
        </rect>
        
        <!-- Floating particles -->
        <circle cx="30" cy="40" r="2" fill="#667eea" opacity="0.6">
          <animate attributeName="cy" values="40;30;40" dur="3s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.6;0.2;0.6" dur="3s" repeatCount="indefinite" />
        </circle>
        <circle cx="90" cy="60" r="2" fill="#764ba2" opacity="0.6">
          <animate attributeName="cy" values="60;50;60" dur="4s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.6;0.2;0.6" dur="4s" repeatCount="indefinite" />
        </circle>
        <circle cx="50" cy="25" r="1.5" fill="#f093fb" opacity="0.5">
          <animate attributeName="cy" values="25;15;25" dur="5s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.5;0.1;0.5" dur="5s" repeatCount="indefinite" />
        </circle>
        <circle cx="70" cy="95" r="1.5" fill="#667eea" opacity="0.5">
          <animate attributeName="cy" values="95;85;95" dur="3.5s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.5;0.1;0.5" dur="3.5s" repeatCount="indefinite" />
        </circle>
      </svg>
    `;
  }
  
  lockScreen.classList.add('active', 'locked');
  lockScreen.classList.remove('unlocking');
  
  // Single tap to wake
  const wakeHandler = (e) => {
    if (this.state.lockScreenState === 'locked') {
      this.state.lockScreenState = 'unlocking';
      lockScreen.classList.remove('locked');
      lockScreen.classList.add('unlocking');
      document.getElementById('lockDisplay').textContent = '';
      lockScreen.removeEventListener('click', wakeHandler);
    }
  };
  
  lockScreen.addEventListener('click', wakeHandler);
};

POS.handleLockInput = function(val) {
  if (val === 'C') {
    this.state.lockInput = '';
    document.getElementById('lockDisplay').textContent = '';
  } else if (val === 'OK') {
    if (this.state.lockInput === this.state.lockCode) {
      document.getElementById('lockScreen').classList.remove('active', 'unlocking', 'locked');
      this.state.lockInput = '';
      this.state.lockScreenState = 'locked';
    } else {
      this.showMessageModal('Invalid Code', 'The kiosk code you entered is incorrect. Please try again.');
      this.state.lockInput = '';
      document.getElementById('lockDisplay').textContent = '';
    }
  } else {
    this.state.lockInput += val;
    const display = document.getElementById('lockDisplay');
    display.textContent = this.state.lockInput;
    
    // Auto-unlock if code matches
    if (this.state.lockInput.length === this.state.lockCode.length) {
      if (this.state.lockInput === this.state.lockCode) {
        // Small delay for visual feedback
        setTimeout(() => {
          document.getElementById('lockScreen').classList.remove('active', 'unlocking', 'locked');
          this.state.lockInput = '';
          this.state.lockScreenState = 'locked';
        }, 200);
      } else {
        // Wrong code - shake and clear
        display.style.animation = 'shake 0.5s';
        setTimeout(() => {
          display.style.animation = '';
          this.state.lockInput = '';
          display.textContent = '';
        }, 500);
      }
    }
  }
};

// Add shake animation to CSS if not exists
if (!document.querySelector('#lockShakeStyle')) {
  const style = document.createElement('style');
  style.id = 'lockShakeStyle';
  style.textContent = `
    @keyframes shake {
      0%, 100% { transform: translateX(0); }
      10%, 30%, 50%, 70%, 90% { transform: translateX(-10px); }
      20%, 40%, 60%, 80% { transform: translateX(10px); }
    }
  `;
  document.head.appendChild(style);
}
