// qrManager.js - Handles QR code generation and scanning
export class QRManager {
    static generateQRCode(elementId, data, options = {}) {
        return new Promise((resolve, reject) => {
            try {
                const element = document.getElementById(elementId);
                if (!element) {
                    throw new Error(`Element with id '${elementId}' not found`);
                }
                
                // Clear any existing QR code
                element.innerHTML = '';
                
                // Default options
                const qrOptions = {
                    width: options.width || 200,
                    colorDark: options.colorDark || '#000000',
                    colorLight: options.colorLight || '#ffffff',
                    correctLevel: options.correctLevel || 'H' // L, M, Q, H
                };
                
                // Create QR code using qrcode-generator
                const qr = qrcode(0, qrOptions.correctLevel);
                const dataString = typeof data === 'string' ? data : JSON.stringify(data);
                qr.addData(dataString);
                qr.make();
                
                // Create an image element
                const img = document.createElement('img');
                img.src = qr.createDataURL(10, 0); // 10 = size, 0 = margin
                img.alt = 'QR Code';
                img.style.width = `${qrOptions.width}px`;
                img.style.height = 'auto';
                
                // Add to container
                element.appendChild(img);
                
                resolve(img);
            } catch (error) {
                console.error('Error generating QR code:', error);
                reject(error);
            }
        });
    }

    static scanQRCode(videoElement, onSuccess, onError) {
        if (!navigator.mediaDevices) {
            onError('Camera access not supported in this browser');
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
                                onSuccess(data);
                                return; // Stop scanning after successful read
                            } catch (e) {
                                // Not a valid JSON, might be a different format
                                onSuccess(code.data);
                                return; // Stop scanning after successful read
                            }
                        }
                    }
                    requestAnimationFrame(tick);
                }
                
                tick();
            })
            .catch((err) => {
                onError(`Error accessing camera: ${err.message}`);
            });
    }

    static stopScan(videoElement) {
        if (videoElement.srcObject) {
            const tracks = videoElement.srcObject.getTracks();
            tracks.forEach(track => track.stop());
            videoElement.srcObject = null;
        }
    }
}

// Make QRManager available globally for backward compatibility
if (typeof window !== 'undefined') {
    window.QRManager = QRManager;
}