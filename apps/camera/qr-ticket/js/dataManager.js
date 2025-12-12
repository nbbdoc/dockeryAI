// dataManager.js - Handles data import/export functionality
export class DataManager {
    static exportData() {
        const data = {
            keys: JSON.parse(localStorage.getItem('keys') || '{}'),
            adminKey: localStorage.getItem('adminKey'),
            scannedKeys: JSON.parse(localStorage.getItem('scannedKeys') || '[]'),
            exportDate: new Date().toISOString(),
            version: '1.0'
        };
        
        const dataStr = JSON.stringify(data, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        
        const exportName = `qr-access-backup-${new Date().toISOString().split('T')[0]}.json`;
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportName);
        linkElement.click();
        
        return true;
    }
    
    static exportDataAsQR() {
        const data = {
            keys: JSON.parse(localStorage.getItem('keys') || '{}'),
            adminKey: localStorage.getItem('adminKey'),
            scannedKeys: JSON.parse(localStorage.getItem('scannedKeys') || '[]'),
            exportDate: new Date().toISOString(),
            version: '1.0'
        };
        
        return data;
    }
    
    static importData(file) {
        return new Promise((resolve, reject) => {
            if (!file) {
                reject('No file selected');
                return;
            }
            
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const data = JSON.parse(event.target.result);
                    
                    // Clear existing data
                    localStorage.clear();
                    
                    // Import all data
                    if (data.keys) {
                        localStorage.setItem('keys', JSON.stringify(data.keys));
                    }
                    
                    if (data.adminKey) {
                        localStorage.setItem('adminKey', data.adminKey);
                    }
                    
                    if (data.scannedKeys) {
                        localStorage.setItem('scannedKeys', JSON.stringify(data.scannedKeys));
                    }
                    
                    resolve('Data imported successfully');
                } catch (error) {
                    reject('Invalid file format');
                }
            };
            
            reader.onerror = () => {
                reject('Error reading file');
            };
            
            reader.readAsText(file);
        });
    }
    
    static importDataFromQR(qrData) {
        return new Promise((resolve, reject) => {
            try {
                const data = typeof qrData === 'string' ? JSON.parse(qrData) : qrData;
                
                // Clear existing data
                localStorage.clear();
                
                // Import all data
                if (data.keys) {
                    localStorage.setItem('keys', JSON.stringify(data.keys));
                }
                
                if (data.adminKey) {
                    localStorage.setItem('adminKey', data.adminKey);
                }
                
                if (data.scannedKeys) {
                    localStorage.setItem('scannedKeys', JSON.stringify(data.scannedKeys));
                }
                
                resolve('Data imported successfully from QR');
            } catch (error) {
                reject('Invalid QR data format');
            }
        });
    }
}

// Make DataManager available globally for backward compatibility
if (typeof window !== 'undefined') {
    window.DataManager = DataManager;
}