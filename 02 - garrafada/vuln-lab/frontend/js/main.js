// API Base URL
var API_URL = '/api';

// Utility functions
function showAlert(message, type = 'info') {
    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    alert.textContent = message;

    const container = document.querySelector('.challenge-container') || document.querySelector('.container');
    container.insertBefore(alert, container.firstChild);

    setTimeout(() => alert.remove(), 5000);
}

// Load saved flags
function loadFlags() {
    const flags = JSON.parse(localStorage.getItem('capturedFlags') || '[]');
    const container = document.getElementById('flags-container');

    if (container) {
        if (flags.length > 0) {
            container.innerHTML = flags.map(f => `
                <div class="flag-box">
                    <strong>${f.challenge}:</strong> ${f.flag}
                </div>
            `).join('');
        }
    }
}

// Save flag
function saveFlag(challenge, flag) {
    const flags = JSON.parse(localStorage.getItem('capturedFlags') || '[]');
    if (!flags.find(f => f.challenge === challenge)) {
        flags.push({ challenge, flag, capturedAt: new Date().toISOString() });
        localStorage.setItem('capturedFlags', JSON.stringify(flags));
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', loadFlags);
