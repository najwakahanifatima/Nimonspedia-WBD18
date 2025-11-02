class AnalyticsCard {
    constructor() {
        this.isLoading = false;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.updateButtonText(); // Set initial button text
    }

    setupEventListeners() {
        const csvBtn = document.getElementById('exportCsvBtn');
        const excelBtn = document.getElementById('exportExcelBtn');
        const timeRangeSelect = document.getElementById('exportTimeRange');
        
        if (csvBtn) {
            csvBtn.addEventListener('click', () => this.handleExport('csv'));
        }
        
        if (excelBtn) {
            excelBtn.addEventListener('click', () => this.handleExport('excel'));
        }

        if (timeRangeSelect) {
            timeRangeSelect.addEventListener('change', () => this.updateButtonText());
        }
    }

    updateButtonText() {
        const csvBtn = document.getElementById('exportCsvBtn');
        const excelBtn = document.getElementById('exportExcelBtn');
        
        if (csvBtn && !csvBtn.classList.contains('export-loading')) {
            csvBtn.textContent = 'Export CSV';
        }
        
        if (excelBtn && !excelBtn.classList.contains('export-loading')) {
            excelBtn.textContent = 'Export Excel';
        }
    }

    async handleExport(format) {
        if (this.isLoading) return;

        const timeRange = document.getElementById('exportTimeRange')?.value || '30';
        const button = document.getElementById(format === 'csv' ? 'exportCsvBtn' : 'exportExcelBtn');
        
        if (!button) return;

        // Show loading state
        this.setButtonLoadingState(button, true, format);
        this.setCardLoadingState(true);
        
        const xhr = new XMLHttpRequest();
        xhr.open('POST', `/api/seller/export/${format}?period=${timeRange}`, true);
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.responseType = 'blob';
        
        xhr.onload = function() {
            if (xhr.status === 200) {
                try {
                    // Handle file download
                    this.downloadFile(xhr.response, format);
                    this.showCustomAlert('success', `File ${format.toUpperCase()} berhasil diunduh!`);
                } catch (error) {
                    console.error('Download error:', error);
                    this.showCustomAlert('error', `Gagal mengunduh file ${format.toUpperCase()}.`);
                }
            } else {
                console.error('Export failed:', xhr.status);
                this.showCustomAlert('error', `Gagal mengunduh file ${format.toUpperCase()}.`);
            }
            this.setButtonLoadingState(button, false, format);
            this.setCardLoadingState(false);
        }.bind(this);
        
        xhr.onerror = function() {
            console.error('Network error during export');
            this.showCustomAlert('error', `Gagal mengunduh file ${format.toUpperCase()}.`);
            this.setButtonLoadingState(button, false, format);
            this.setCardLoadingState(false);
        }.bind(this);
        
        xhr.send(JSON.stringify({
            timeRange: timeRange,
            includeProducts: true,
            includeOrders: true,
            includeAnalytics: true
        }));
    }

    setButtonLoadingState(button, loading, format) {
        if (!button) return;

        button.classList.toggle('export-loading', loading);
        button.disabled = loading;
        
        if (loading) {
            button.dataset.originalText = button.textContent;
            button.textContent = 'Memproses...';
        } else {
            const originalText = format === 'csv' ? 'Export CSV' : 'Export Excel';
            button.textContent = button.dataset.originalText || originalText;
        }
    }

    setCardLoadingState(loading) {
        this.isLoading = loading;
        const card = document.querySelector('.analytics-card');
        if (card) {
            card.classList.toggle('loading', loading);
        }
    }

    downloadFile(blob, format) {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        
        const today = new Date().toISOString().split('T')[0];
        const fileName = `store-analytics-${today}.${format === 'csv' ? 'csv' : 'xlsx'}`;
        a.download = fileName;
        
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
    }

    showNotification(message, type = 'info') {
        // Remove existing notification
        const existing = document.querySelector('.analytics-notification');
        if (existing) {
            existing.remove();
        }

        const notification = document.createElement('div');
        notification.className = `analytics-notification notification-${type}`;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 1rem 1.5rem;
            border-radius: 8px;
            font-size: 0.9rem;
            font-weight: 500;
            z-index: 9999;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            transition: opacity 0.3s ease;
            max-width: 320px;
        `;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.opacity = '0';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 4000);
    }

    // Public method to get period value
    getCurrentPeriod() {
        return document.getElementById('exportTimeRange')?.value || '30';
    }

    // Public method to set period
    setPeriod(period) {
        const select = document.getElementById('exportTimeRange');
        if (select) {
            select.value = period;
            this.updateButtonText();
        }
    }

    // Public method to refresh the component
    refresh() {
        this.updateButtonText();
    }

    // Public method to get period text for debugging
    getPeriodText() {
        const select = document.getElementById('exportTimeRange');
        if (select) {
            return select.options[select.selectedIndex].text;
        }
        return '30 Hari Terakhir';
    }
}

// Export for use in other modules
export default AnalyticsCard;

// Auto-initialize if DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.analyticsCard = new AnalyticsCard();
    });
} else {
    window.analyticsCard = new AnalyticsCard();
}