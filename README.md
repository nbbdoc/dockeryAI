# dockeryAI

A mobile-first web assistant application with multiple integrated tools and features.

## Features

- **Ask AI**: Voice-powered command tool using offline Browser Speech Recognition ( previously used Gemini API)
- **Multiple Apps**: Camera apps (Motion, QuickCam), QR Handshake, POS system, and more
- **Configurable Interface**: Dark mode, customizable colors, transparency settings
- **Keyboard Shortcuts**: Efficient navigation with customizable shortcuts
- **Secure Key Management**: API keys stored locally in browser, never shared externally

### Keyboard Shortcuts

- `Ctrl+K` - Open search
- `Ctrl+J` - Open AI assistant (voice input)
- `Ctrl+M` - Open settings/config
- `Ctrl+L` - Open menu
- `Escape` - Close modals/menus


## Usage

### [offline] "AI" Assistant

- Press the microphone button or use `Ctrl+J` to activate voice input
- Speak your command.
- The offline assistant can help navigate to different apps. 

### Navigation

- **Menu**: Click the hamburger menu or press `Ctrl+L`
- **Search**: Press `Ctrl+K` to search for apps and features
- **Settings**: Press `Ctrl+M` to open configuration
- **AI Assistant**: Press `Ctrl+J` or click the microphone button

### Available Apps

- **Motion Detection**: Camera-based motion detection
- **QuickCam**: Quick camera access
- **QR Handshake**: QR code scanning and sharing
- **POS System**: Point of Sale functionality
- **speakOS**: Free-flow speech to text, writing application. 

## Configuration

The application stores all settings locally in your browser:

- **Dark Mode**: Toggle dark/light theme
- **Background Color**: Customize the interface color
- **Transparency**: Adjust interface opacity
- **Keyboard Shortcuts**: Customize shortcut keys

### Profile Management

dockeryAI supports profile export/import for easy device synchronization:

#### Export Profile
- Go to Settings (Ctrl+M or gear icon)
- Click "Export Profile" button
- Downloads `dockeryAI.key` file with all your settings
- File includes: UI preferences, API keys, shortcuts, and workspace credentials

#### Import Profile
- Open dockeryAI on new device
- Go to Settings
- Click "Import Profile" button
- Select your `dockeryAI.key` file
- All settings load automatically

#### Profile File Structure
The exported `dockeryAI.key` file contains:
```json
{
  "version": "1.0",
  "exported": "2025-12-04T...",
  "ui": {
    "darkMode": true,
    "backgroundColor": "#008080",
    "transparency": 1
  },
  "keyboard": {
    "searchShortcut": "k",
    "askaiShortcut": "j",
    "configShortcut": "m",
    "menuShortcut": "l"
  },
  "api": {
    "geminiApiKey": "your-api-key",
    "firebaseConfig": "your-firebase-config"
  },
  "workspace": {
    "secretKey": "your-workspace-key"
  }
}
```


## Security Notes

- **BYOK Model**: You maintain full control over your API keys
- API keys are stored only in your local browser storage (localStorage)
- No API keys are sent to external servers except Google's AI API
- Always keep your API keys private and never share them
- Consider creating separate API keys for different applications
- Your API key is never transmitted to dockeryAI servers or third parties

## Troubleshooting


### Voice Recognition Issues

1. Check that your browser supports Web Speech API (Chrome/Edge recommended)
2. Ensure microphone permissions are granted
3. Try using a different browser if issues persist
4. Test with ngrok URL if localhost causes permission issues


## Development

This application uses:
- HTML5, CSS3, JavaScript (ES6+)
- jQuery for DOM manipulation
- Web Speech API for voice recognition
- Google Generative Language API (Gemini)
- LocalStorage for configuration persistence

## License

This project is provided as-is for educational and personal use. Please ensure you comply with Google's API terms of service and usage policies.
