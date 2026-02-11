// Dashboard Monitoring JavaScript

// DOM Elements
const refreshBtn = document.querySelector('.btn-refresh');
const currentTimeElement = document.getElementById('current-time');
const progressCircles = document.querySelectorAll('.circle');
const progressBars = document.querySelectorAll('.progress-fill');
const viewButtons = document.querySelectorAll('.btn-view');
const exportButtons = document.querySelectorAll('.btn-export');

// Update current time
function updateCurrentTime() {
    const now = new Date();
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    };
    const formattedTime = now.toLocaleDateString('id-ID', options);
    currentTimeElement.textContent = formattedTime;
}

// Animate progress circles
function animateProgressCircles() {
    progressCircles.forEach(circle => {
        const percent = parseInt(circle.dataset.percent);
        circle.style.background = `conic-gradient(#3498db ${percent * 3.6}deg, #e0e0e0 0deg)`;
    });
}

// Refresh dashboard data
function refreshDashboard() {
    // Show loading state
    const originalText = refreshBtn.innerHTML;
    refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Memperbarui...';
    refreshBtn.disabled = true;
    
    // Simulate API call delay
    setTimeout(() => {
        // Update timestamp
        updateCurrentTime();
        
        // In a real application, you would fetch new data from API here
        // For now, we'll just simulate random data updates
        simulateDataUpdate();
        
        // Restore button state
        refreshBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Refresh';
        refreshBtn.disabled = false;
        
        // Show success notification
        showNotification('Dashboard berhasil diperbarui!', 'success');
    }, 1500);
}

// Simulate data update (for demo purposes)
function simulateDataUpdate() {
    // Update random progress values
    const progressElements = document.querySelectorAll('.progress-label span');
    progressElements.forEach(element => {
        const currentValue = parseInt(element.textContent.replace('%', ''));
        const randomChange = Math.floor(Math.random() * 20) - 5; // -5% to +15%
        let newValue = Math.max(0, Math.min(100, currentValue + randomChange));
        element.textContent = `${newValue}%`;
        
        // Update corresponding progress bar
        const progressContainer = element.closest('.progress-bar-container');
        if (progressContainer) {
            const progressFill = progressContainer.querySelector('.progress-fill');
            if (progressFill) {
                progressFill.style.width = `${newValue}%`;
            }
        }
    });
    
    // Update progress circles
    progressCircles.forEach(circle => {
        const currentPercent = parseInt(circle.dataset.percent);
        const randomChange = Math.floor(Math.random() * 20) - 5;
        let newPercent = Math.max(0, Math.min(100, currentPercent + randomChange));
        circle.dataset.percent = newPercent;
        circle.querySelector('span').textContent = `${newPercent}%`;
        circle.style.background = `conic-gradient(#3498db ${newPercent * 3.6}deg, #e0e0e0 0deg)`;
    });
    
    // Update some stat values
    const statValues = document.querySelectorAll('.stat-value');
    statValues.forEach((stat, index) => {
        if (index === 1) { // SN Terinput Global
            const currentValue = parseInt(stat.textContent);
            const randomIncrease = Math.floor(Math.random() * 10);
            stat.textContent = currentValue + randomIncrease;
            
            // Update percentage
            const totalTarget = 273;
            const percentage = ((currentValue + randomIncrease) / totalTarget * 100).toFixed(2);
            document.querySelector('.stat-card:nth-child(3) .stat-value').textContent = `${percentage}%`;
            document.querySelector('.stat-card:nth-child(3) .circle span').textContent = `${percentage}%`;
            document.querySelector('.stat-card:nth-child(3) .circle').dataset.percent = parseFloat(percentage);
        }
    });
}

// Handle view button clicks
function handleViewClick(event) {
    const row = event.target.closest('tr');
    const docNo = row.cells[0].textContent;
    showNotification(`Melihat detail untuk ${docNo}`, 'info');
    
    // In a real application, you would navigate to detail page or show modal
    console.log(`View details for: ${docNo}`);
}

// Handle export button clicks
function handleExportClick(event) {
    const row = event.target.closest('tr');
    const docNo = row.cells[0].textContent;
    showNotification(`Mengekspor data untuk ${docNo}`, 'info');
    
    // In a real application, you would trigger download here
    console.log(`Export data for: ${docNo}`);
}

// Initialize dashboard
function initializeDashboard() {
    // Update time on load
    updateCurrentTime();
    
    // Animate progress circles
    animateProgressCircles();
    
    // Update time every minute
    setInterval(updateCurrentTime, 60000);
    
    // Simulate real-time updates every 30 seconds
    setInterval(() => {
        simulateDataUpdate();
    }, 30000);
    
    // Add event listeners
    if (refreshBtn) {
        refreshBtn.addEventListener('click', refreshDashboard);
    }
    
    // Add event listeners to action buttons
    viewButtons.forEach(button => {
        button.addEventListener('click', handleViewClick);
    });
    
    exportButtons.forEach(button => {
        button.addEventListener('click', handleExportClick);
    });
    
    // Add click event to progress sections for drill-down
    const progressItems = document.querySelectorAll('.doc-progress-item, .sku-item, .batch-item, .trace-item');
    progressItems.forEach(item => {
        item.addEventListener('click', function() {
            const sectionType = this.closest('.section-card').querySelector('h3').textContent;
            showNotification(`Melihat detail ${sectionType}`, 'info');
        });
    });
}

// Notification function (reuse from main script)
function showNotification(message, type = 'info') {
    // Remove existing notification
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    // Style the notification
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 25px;
        border-radius: 8px;
        color: white;
        font-weight: 600;
        z-index: 1000;
        box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        animation: slideIn 0.3s ease-out;
    `;
    
    // Set background color based on type
    if (type === 'success') {
        notification.style.backgroundColor = '#27ae60';
    } else if (type === 'error') {
        notification.style.backgroundColor = '#e74c3c';
    } else {
        notification.style.backgroundColor = '#3498db';
    }
    
    // Add to the page
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', initializeDashboard);