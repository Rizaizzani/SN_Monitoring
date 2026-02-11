// Serial Input Page JavaScript

// Data untuk halaman input serial number
let currentDocument = null;
let traceData = [];
let currentTrace = null;

// DOM Elements
const docNoElement = document.getElementById('doc-no');
const skuCodeElement = document.getElementById('sku-code');
const skuDescElement = document.getElementById('sku-desc');
const totalTargetElement = document.getElementById('total-target');
const totalInputElement = document.getElementById('total-input');
const traceSections = document.querySelector('.trace-sections');
const serialModal = document.getElementById('serialModal');
const modalTraceId = document.getElementById('modal-trace-id');
const modalBatch = document.getElementById('modal-batch');
const modalProgress = document.getElementById('modal-progress');
const serialInput = document.getElementById('serial-input');
const lastSerialElement = document.getElementById('last-serial');
const modalSubmitBtn = document.getElementById('modal-submit');
const modalCancelBtn = document.getElementById('modal-cancel');
const refreshBtn = document.getElementById('refreshBtn');
const operatorNameElement = document.getElementById('operator-name');
const currentTimeElement = document.getElementById('current-time');

// Inisialisasi data dari URL parameter atau localStorage
function initializePageData() {
    // Ambil data dokumen dari URL parameter atau localStorage
    const urlParams = new URLSearchParams(window.location.search);
    const docId = urlParams.get('doc') || localStorage.getItem('currentDocId');
    
    if (!docId) {
        showNotification('Tidak ada dokumen yang dipilih!', 'error');
        setTimeout(() => window.location.href = 'index.html', 2000);
        return;
    }
    
    // Ambil data global
    const globalData = getGlobalData();
    
    // Cari dokumen
    currentDocument = globalData.documents.find(doc => doc.id === docId);
    
    if (!currentDocument) {
        showNotification('Dokumen tidak ditemukan!', 'error');
        setTimeout(() => window.location.href = 'index.html', 2000);
        return;
    }
    
    // Update tampilan header
    updateHeaderInfo();
    
    // Generate trace data (jika belum ada)
    initializeTraceData();
    
    // Render trace sections
    renderTraceSections();
    
    // Update total input
    updateTotalInput();
    
    // Set operator name
    operatorNameElement.textContent = localStorage.getItem('operatorName') || 'Administrator';
    
    // Update current time
    updateCurrentTime();
    
    // Auto-refresh time setiap menit
    setInterval(updateCurrentTime, 60000);
}

// Update header information
function updateHeaderInfo() {
    if (!currentDocument) return;
    
    docNoElement.textContent = currentDocument.id;
    
    // Generate SKU info based on document ID
    const skuMap = {
        'DOC001': { code: 'TY-W-99-10020-0248', desc: 'WL ID 10.00R20 18PR (149/146F) CB332 TT' },
        'DOC002': { code: 'T=W=66=10030=03=06', desc: 'TL ID 11.00R20 16PR (152/148K) CB335' },
        'DOC003': { code: 'T=W=65=10030=03=06', desc: 'WL ID 12.00R20 18PR (154/150L) CB338' },
        'DOC004': { code: 'T=W=99=10020=02=48', desc: 'TL ID 13.00R20 20PR (156/151M) CB340' },
        'DOC005': { code: 'T=W=88=10025=04=12', desc: 'WL ID 14.00R20 22PR (158/153N) CB345' },
        'DOC006': { code: 'T=W=77=10030=05=18', desc: 'TL ID 15.00R20 24PR (160/155P) CB350' },
        'DOC007': { code: 'T=W=66=10035=06=24', desc: 'WL ID 16.00R20 26PR (162/157Q) CB355' }
    };
    
    const skuInfo = skuMap[currentDocument.id] || { 
        code: 'TY-W-99-10020-0248', 
        desc: 'WL ID 10.00R20 18PR (149/146F) CB332 TT' 
    };
    
    skuCodeElement.textContent = skuInfo.code;
    skuDescElement.textContent = skuInfo.desc;
    totalTargetElement.textContent = currentDocument.items;
}

// Initialize trace data
function initializeTraceData() {
    // Generate trace data berdasarkan dokumen
    const traceCount = Math.ceil(currentDocument.items / 10); // ~10 item per trace
    traceData = [];
    
    for (let i = 1; i <= traceCount; i++) {
        const traceId = `TML251119${String(i + 33).padStart(4, '0')}`;
        const batchNumber = i <= 3 ? '3325' : '3425'; // 3 pertama batch 3325, sisanya 3425
        const targetQty = i === 1 ? 9 : 10; // Trace pertama 9, lainnya 10
        const inputCount = getTraceInputCount(traceId);
        
        traceData.push({
            id: traceId,
            batch: batchNumber,
            target: targetQty,
            input: inputCount,
            serials: getTraceSerials(traceId)
        });
    }
}

// Get trace input count from localStorage
function getTraceInputCount(traceId) {
    const progressData = JSON.parse(localStorage.getItem('traceProgress') || '{}');
    return progressData[traceId]?.input || 0;
}

// Get trace serials from localStorage
function getTraceSerials(traceId) {
    const progressData = JSON.parse(localStorage.getItem('traceProgress') || '{}');
    return progressData[traceId]?.serials || [];
}

// Save trace data to localStorage
function saveTraceData(traceId, serialNumber) {
    const progressData = JSON.parse(localStorage.getItem('traceProgress') || '{}');
    
    if (!progressData[traceId]) {
        progressData[traceId] = {
            input: 0,
            serials: []
        };
    }
    
    progressData[traceId].input++;
    progressData[traceId].serials.push({
        number: serialNumber,
        timestamp: new Date().toISOString()
    });
    
    localStorage.setItem('traceProgress', JSON.stringify(progressData));
    
    // Update global progress data
    updateGlobalProgressData(traceId, serialNumber);
    
    return progressData[traceId];
}

// Update global progress data
function updateGlobalProgressData(traceId, serialNumber) {
    const globalData = getGlobalData();
    const trace = traceData.find(t => t.id === traceId);
    
    if (trace && currentDocument) {
        // Update trace data lokal
        trace.input++;
        trace.serials.push(serialNumber);
        
        // Update dokumen progress di data global
        let docProgress = globalData.inputProgress.find(p => p.docId === currentDocument.id);
        
        if (!docProgress) {
            docProgress = {
                docId: currentDocument.id,
                inputCount: 0,
                targetCount: currentDocument.items,
                serialNumbers: []
            };
            globalData.inputProgress.push(docProgress);
        }
        
        docProgress.inputCount++;
        docProgress.serialNumbers.push({
            number: serialNumber,
            sku: skuCodeElement.textContent,
            batch: trace.batch,
            timestamp: new Date().toISOString()
        });
        
        saveGlobalData(globalData);
        
        // Update tampilan total input
        updateTotalInput();
        
        // Trigger update monitoring jika halaman monitoring terbuka
        if (typeof window.updateMonitoringDashboard === 'function') {
            window.updateMonitoringDashboard();
        }
    }
}

// Update total input display
function updateTotalInput() {
    const globalData = getGlobalData();
    const docProgress = globalData.inputProgress.find(p => p.docId === currentDocument.id);
    const totalInput = docProgress ? docProgress.inputCount : 0;
    
    totalInputElement.textContent = totalInput;
    
    // Update progress di setiap trace
    traceData.forEach(trace => {
        const traceInput = getTraceInputCount(trace.id);
        trace.input = traceInput;
    });
}

// Render trace sections
function renderTraceSections() {
    traceSections.innerHTML = '';
    
    traceData.forEach(trace => {
        const percentage = ((trace.input / trace.target) * 100).toFixed(2);
        
        const traceCard = document.createElement('div');
        traceCard.className = 'trace-card';
        traceCard.innerHTML = `
            <div class="trace-header">
                <div class="trace-title">
                    <i class="fas fa-fingerprint"></i>
                    <h3>TRACE ID: <span class="trace-id">${trace.id}</span></h3>
                </div>
                <div class="batch-info">
                    <i class="fas fa-layer-group"></i>
                    <strong>Batch Number:</strong> ${trace.batch}
                </div>
            </div>
            
            <div class="progress-info">
                <div class="progress-stats">
                    ${trace.input} / ${trace.target} (${percentage}%)
                </div>
                <div class="progress-bar-large">
                    <div class="progress-fill-large" style="width: ${percentage}%"></div>
                </div>
            </div>
            
            <div class="serial-input-area">
                <h4><i class="fas fa-keyboard"></i> Masukkan Serial Number</h4>
                <div class="input-container">
                    <input type="text" 
                           class="trace-input" 
                           data-trace="${trace.id}"
                           placeholder="Scan atau ketik serial number di sini..."
                           autocomplete="off">
                </div>
                <div class="input-hint">
                    <i class="fas fa-info-circle"></i> Fokuskan kursor di input dan scan barcode
                </div>
                
                <div class="recent-serials">
                    <h5><i class="fas fa-history"></i> Serial Number Terbaru</h5>
                    <div class="serial-list" id="serials-${trace.id}">
                        ${renderRecentSerials(trace.serials)}
                    </div>
                </div>
                
                <div class="action-buttons">
                    <button class="btn-submit" data-trace="${trace.id}">
                        <i class="fas fa-paper-plane"></i> Submit SN
                    </button>
                    <button class="btn-clear" data-trace="${trace.id}">
                        <i class="fas fa-trash"></i> Clear Input
                    </button>
                </div>
            </div>
        `;
        
        traceSections.appendChild(traceCard);
    });
    
    // Add event listeners to inputs and buttons
    addTraceEventListeners();
}

// Render recent serials
function renderRecentSerials(serials) {
    if (!serials || serials.length === 0) {
        return '<div class="no-data">Belum ada serial number yang diinput</div>';
    }
    
    const recent = serials.slice(-5).reverse(); // 5 terbaru
    return recent.map(serial => `
        <div class="serial-badge">
            <i class="fas fa-barcode"></i>
            ${typeof serial === 'object' ? serial.number : serial}
            <span class="remove-serial" onclick="removeSerial(this, '${typeof serial === 'object' ? serial.number : serial}')">
                <i class="fas fa-times"></i>
            </span>
        </div>
    `).join('');
}

// Add event listeners to trace elements
function addTraceEventListeners() {
    // Input field listeners
    document.querySelectorAll('.trace-input').forEach(input => {
        input.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                const serialNumber = this.value.trim();
                const traceId = this.dataset.trace;
                
                if (serialNumber) {
                    processSerialInput(traceId, serialNumber);
                    this.value = '';
                    this.focus();
                }
            }
        });
        
        input.addEventListener('focus', function() {
            this.select();
        });
    });
    
    // Submit button listeners
    document.querySelectorAll('.btn-submit').forEach(button => {
        button.addEventListener('click', function() {
            const traceId = this.dataset.trace;
            const inputField = document.querySelector(`.trace-input[data-trace="${traceId}"]`);
            const serialNumber = inputField ? inputField.value.trim() : '';
            
            if (serialNumber) {
                processSerialInput(traceId, serialNumber);
                if (inputField) {
                    inputField.value = '';
                    inputField.focus();
                }
            } else {
                // Jika input kosong, buka modal
                openSerialModal(traceId);
            }
        });
    });
    
    // Clear button listeners
    document.querySelectorAll('.btn-clear').forEach(button => {
        button.addEventListener('click', function() {
            const traceId = this.dataset.trace;
            const inputField = document.querySelector(`.trace-input[data-trace="${traceId}"]`);
            if (inputField) {
                inputField.value = '';
                inputField.focus();
            }
        });
    });
}

// Process serial number input
function processSerialInput(traceId, serialNumber) {
    const trace = traceData.find(t => t.id === traceId);
    
    if (!trace) {
        showNotification('Trace ID tidak ditemukan!', 'error');
        return;
    }
    
    if (trace.input >= trace.target) {
        showNotification(`Trace ${traceId} sudah mencapai target (${trace.target})!`, 'error');
        return;
    }
    
    // Validasi serial number (minimal 8 karakter)
    if (serialNumber.length < 8) {
        showNotification('Serial number terlalu pendek! Minimal 8 karakter.', 'error');
        return;
    }
    
    // Simpan ke localStorage
    const updatedTrace = saveTraceData(traceId, serialNumber);
    
    // Update tampilan
    updateTraceDisplay(traceId, updatedTrace);
    
    // Tampilkan notifikasi sukses
    showNotification(`Serial number ${serialNumber} berhasil disimpan ke ${traceId}`, 'success');
    
    // Play success sound (optional)
    playSuccessSound();
}

// Update trace display
function updateTraceDisplay(traceId, traceData) {
    const traceElement = document.querySelector(`.trace-card .trace-id:contains("${traceId}")`)?.closest('.trace-card');
    
    if (traceElement) {
        const percentage = ((traceData.input / traceData.target) * 100).toFixed(2);
        
        // Update progress stats
        const progressStats = traceElement.querySelector('.progress-stats');
        if (progressStats) {
            progressStats.textContent = `${traceData.input} / ${traceData.target} (${percentage}%)`;
        }
        
        // Update progress bar
        const progressFill = traceElement.querySelector('.progress-fill-large');
        if (progressFill) {
            progressFill.style.width = `${percentage}%`;
        }
        
        // Update recent serials
        const serialsContainer = traceElement.querySelector(`#serials-${traceId}`);
        if (serialsContainer) {
            serialsContainer.innerHTML = renderRecentSerials(traceData.serials);
        }
    }
    
    // Update total input
    updateTotalInput();
}

// Remove serial number
function removeSerial(element, serialNumber) {
    if (!confirm(`Hapus serial number ${serialNumber}?`)) {
        return;
    }
    
    // Implementasi penghapusan serial number
    showNotification(`Serial number ${serialNumber} dihapus`, 'info');
    
    // Hapus elemen dari tampilan
    const badge = element.closest('.serial-badge');
    if (badge) {
        badge.style.animation = 'serialAdded 0.3s ease-out reverse';
        setTimeout(() => badge.remove(), 300);
    }
}

// Open serial input modal
function openSerialModal(traceId) {
    const trace = traceData.find(t => t.id === traceId);
    
    if (!trace) return;
    
    currentTrace = trace;
    
    const percentage = ((trace.input / trace.target) * 100).toFixed(2);
    
    // Update modal content
    modalTraceId.textContent = trace.id;
    modalBatch.textContent = trace.batch;
    modalProgress.textContent = `${trace.input} / ${trace.target} (${percentage}%)`;
    
    // Reset input
    serialInput.value = '';
    lastSerialElement.textContent = trace.serials.length > 0 
        ? trace.serials[trace.serials.length - 1].number 
        : 'Belum ada input';
    
    // Show modal
    serialModal.classList.add('active');
    serialInput.focus();
}

// Close serial modal
function closeSerialModal() {
    serialModal.classList.remove('active');
    currentTrace = null;
}

// Play success sound
function playSuccessSound() {
    // Create a simple success sound
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 800;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
    } catch (e) {
        console.log('Audio not supported:', e);
    }
}

// Update current time
function updateCurrentTime() {
    if (!currentTimeElement) return;
    
    const now = new Date();
    const timeString = now.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    
    currentTimeElement.textContent = timeString;
}

// Event Listeners
modalSubmitBtn.addEventListener('click', function() {
    const serialNumber = serialInput.value.trim();
    
    if (!serialNumber) {
        showNotification('Masukkan serial number terlebih dahulu!', 'error');
        serialInput.focus();
        return;
    }
    
    if (currentTrace) {
        processSerialInput(currentTrace.id, serialNumber);
        closeSerialModal();
    }
});

modalCancelBtn.addEventListener('click', closeSerialModal);

document.querySelector('.modal-close').addEventListener('click', closeSerialModal);

// Close modal when clicking outside
serialModal.addEventListener('click', function(e) {
    if (e.target === serialModal) {
        closeSerialModal();
    }
});

// Submit on Enter key in modal
serialInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        modalSubmitBtn.click();
    }
});

// Refresh button
refreshBtn.addEventListener('click', function() {
    initializePageData();
    showNotification('Data berhasil direfresh!', 'success');
});

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    initializePageData();
    
    // Initialize mobile menu
    const mobileMenuToggle = document.querySelector('.mobile-menu-toggle');
    const sidebar = document.querySelector('.sidebar');
    
    if (mobileMenuToggle && sidebar) {
        mobileMenuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('mobile-open');
        });
    }
    
    // Add escape key to close modal
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && serialModal.classList.contains('active')) {
            closeSerialModal();
        }
    });
    
    // Auto-focus on first input
    setTimeout(() => {
        const firstInput = document.querySelector('.trace-input');
        if (firstInput) {
            firstInput.focus();
        }
    }, 500);
});