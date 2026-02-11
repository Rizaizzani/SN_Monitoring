// ========== GLOBAL DATA STORAGE ==========
// Data ini akan digunakan oleh semua halaman

// Inisialisasi data global jika belum ada
if (!localStorage.getItem('initialized')) {
    const initialData = {
        documents: [
            { id: 'DOC001', name: 'DOC001 - Pengiriman Unit A', date: '2026-02-01', items: 50 },
            { id: 'DOC002', name: 'DOC002 - Pengiriman Unit B', date: '2026-02-02', items: 25 },
            { id: 'DOC003', name: 'DOC003 - Pengembalian Unit C', date: '2026-02-03', items: 10 },
            { id: 'DOC004', name: 'DOC004 - Pengiriman Unit D', date: '2026-02-04', items: 75 },
            { id: 'DOC005', name: 'DOC005 - Perbaikan Unit E', date: '2026-02-05', items: 15 },
            { id: 'DOC006', name: 'DOC006 - Pengiriman Unit F', date: '2026-02-06', items: 30 },
            { id: 'DOC007', name: 'DOC007 - Pengembalian Unit G', date: '2026-02-07', items: 5 }
        ],
        inputProgress: [],
        selectedDoc: null
    };
    
    localStorage.setItem('documents', JSON.stringify(initialData.documents));
    localStorage.setItem('inputProgress', JSON.stringify(initialData.inputProgress));
    localStorage.setItem('initialized', 'true');
}

// Fungsi untuk mendapatkan data dari localStorage
function getGlobalData() {
    return {
        documents: JSON.parse(localStorage.getItem('documents')) || [],
        inputProgress: JSON.parse(localStorage.getItem('inputProgress')) || [],
        selectedDoc: JSON.parse(localStorage.getItem('selectedDoc')) || null
    };
}

// Fungsi untuk menyimpan data ke localStorage
function saveGlobalData(data) {
    if ('documents' in data) localStorage.setItem('documents', JSON.stringify(data.documents));
    if ('inputProgress' in data) localStorage.setItem('inputProgress', JSON.stringify(data.inputProgress));
    if ('selectedDoc' in data) localStorage.setItem('selectedDoc', JSON.stringify(data.selectedDoc));
}

const MASTER_DOCUMENTS_KEY = 'masterDocuments';

function getMasterDocuments() {
    return JSON.parse(localStorage.getItem(MASTER_DOCUMENTS_KEY) || '[]');
}

function toLegacyDocumentShape(masterDoc, index) {
    const rawDocNo = String(masterDoc.docNo || masterDoc.id || `DOC${String(index + 1).padStart(3, '0')}`);
    const cleanId = String(masterDoc.id || rawDocNo).trim() || `DOC${String(index + 1).padStart(3, '0')}`;
    const totalQty = Number(masterDoc.totalQty || masterDoc.items || 0) || 0;
    const skuCode = String(masterDoc.skuCode || '').trim();
    return {
        id: cleanId,
        docNo: rawDocNo,
        name: `${rawDocNo}${skuCode ? ` - ${skuCode}` : ''}`,
        date: masterDoc.date || new Date().toISOString().slice(0, 10),
        items: totalQty,
        skuCode: skuCode,
        skuDescription: String(masterDoc.skuDescription || '').trim(),
        traces: Array.isArray(masterDoc.traces) ? masterDoc.traces : []
    };
}

function saveMasterDocuments(masterDocs) {
    localStorage.setItem(MASTER_DOCUMENTS_KEY, JSON.stringify(masterDocs));
    const data = getGlobalData();
    data.documents = masterDocs.map((doc, index) => toLegacyDocumentShape(doc, index));
    saveGlobalData(data);
}

function syncDocumentsFromMasterData() {
    const masterDocs = getMasterDocuments();
    if (!masterDocs.length) return;
    const data = getGlobalData();
    data.documents = masterDocs.map((doc, index) => toLegacyDocumentShape(doc, index));
    saveGlobalData(data);
}

function findDocumentById(docId) {
    const data = getGlobalData();
    return data.documents.find(doc => doc.id === docId) || null;
}

// ========== FUNGSI UMUM ==========

// Format date from YYYY-MM-DD to DD/MM/YYYY
function formatDate(dateString) {
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
}

// Show notification message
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

// ========== FUNGSI UNTUK INDEX.HTML ==========

// Initialize the select dropdown with document options
function initializeDocumentSelect() {
    const docSelect = document.getElementById('docSelect');
    if (!docSelect) return;
    syncDocumentsFromMasterData();
    
    // Clear existing options except the first placeholder
    while (docSelect.options.length > 1) {
        docSelect.remove(1);
    }
    
    // Get data from localStorage
    const data = getGlobalData();
    
    // Add document options
    data.documents.forEach(doc => {
        const option = document.createElement('option');
        option.value = doc.id;
        option.textContent = doc.docNo ? `${doc.docNo} - ${doc.skuCode || doc.id}` : doc.name;
        docSelect.appendChild(option);
    });
}

// Navigate to serial input page
function navigateToSerialInput(doc) {
    // Simpan dokumen yang dipilih untuk halaman input serial
    localStorage.setItem('currentDocId', doc.id);
    localStorage.setItem('operatorName', 'Administrator'); // Bisa diambil dari login
    
    // Redirect ke halaman input serial
    window.location.href = `serial-input.html?doc=${doc.id}`;
}

// Handle document selection
function handleDocumentSelect() {
    const docSelect = document.getElementById('docSelect');
    const selectDocBtn = document.getElementById('selectDocBtn');
    const selectedDocInfo = document.getElementById('selectedDocInfo');
    const displayDocNo = document.getElementById('displayDocNo');
    
    const selectedDocId = docSelect.value;
    
    if (!selectedDocId) {
        showNotification('Silakan pilih dokumen terlebih dahulu!', 'error');
        return;
    }
    
    // Get data from localStorage
    const data = getGlobalData();
    const selectedDoc = data.documents.find(doc => doc.id === selectedDocId);
    
    if (selectedDoc) {
        // Update selected doc in localStorage
        data.selectedDoc = selectedDoc;
        saveGlobalData(data);
        
        if (displayDocNo) {
            displayDocNo.textContent = generateDisplayDocNo(selectedDoc.id);
        }
        
        // Show the selected document info card
        selectedDocInfo.classList.remove('hidden');
        
        // Disable the select and button temporarily
        docSelect.disabled = true;
        selectDocBtn.disabled = true;
        selectDocBtn.innerHTML = '<i class="fas fa-check"></i> Dokumen Dipilih';
        
        // Scroll to the selected document info
        selectedDocInfo.scrollIntoView({ behavior: 'smooth' });
        
        // Show success message
        showNotification(`Dokumen ${selectedDoc.id} berhasil dipilih`, 'success');
        
        // Update progress display
        updateProgressDisplay(selectedDoc.id);
    }
}

function generateDisplayDocNo(docId) {
    const targetDoc = findDocumentById(docId);
    if (targetDoc && targetDoc.docNo) {
        return targetDoc.docNo;
    }
    const numericPart = String(docId).replace(/\D/g, '').padStart(3, '0');
    return `LSHASN251119${numericPart}`;
}

function getSkuInfoByDocId(docId) {
    const selectedDoc = findDocumentById(docId);
    if (selectedDoc && (selectedDoc.skuCode || selectedDoc.skuDescription)) {
        return {
            code: selectedDoc.skuCode || '-',
            desc: selectedDoc.skuDescription || '-'
        };
    }

    const skuMap = {
        DOC001: { code: 'TY-W-99-10020-0248', desc: 'WL ID 10.00R20 18PR (149/146F) CB332 TT' },
        DOC002: { code: 'T=W=66=10030=03=06', desc: 'TL ID 11.00R20 16PR (152/148K) CB335' },
        DOC003: { code: 'T=W=65=10030=03=06', desc: 'WL ID 12.00R20 18PR (154/150L) CB338' },
        DOC004: { code: 'T=W=99=10020=02=48', desc: 'TL ID 13.00R20 20PR (156/151M) CB340' },
        DOC005: { code: 'T=W=88=10025=04=12', desc: 'WL ID 14.00R20 22PR (158/153N) CB345' },
        DOC006: { code: 'T=W=77=10030=05=18', desc: 'TL ID 15.00R20 24PR (160/155P) CB350' },
        DOC007: { code: 'T=W=66=10035=06=24', desc: 'WL ID 16.00R20 26PR (162/157Q) CB355' }
    };
    return skuMap[docId] || { code: 'TY-W-99-10020-0248', desc: 'WL ID 10.00R20 18PR (149/146F) CB332 TT' };
}

function getTraceProgressData() {
    return JSON.parse(localStorage.getItem('traceProgressByDoc') || '{}');
}

function saveTraceProgressData(data) {
    localStorage.setItem('traceProgressByDoc', JSON.stringify(data));
}

function buildTraceDataForDoc(doc) {
    const progressByDoc = getTraceProgressData()[doc.id] || {};
    const importedTraces = Array.isArray(doc.traces) ? doc.traces : [];
    if (importedTraces.length) {
        return importedTraces.map((trace, index) => {
            const traceId = String(trace.id || trace.traceId || `TRACE-${index + 1}`);
            const rawTarget = Number(trace.target || trace.qty || 0) || 0;
            const target = rawTarget > 0 ? rawTarget : 10;
            const traceProgress = progressByDoc[traceId] || { input: 0, serials: [] };
            return {
                id: traceId,
                target,
                batch: String(trace.batch || trace.batchNumber || '-'),
                input: Math.min(traceProgress.input || 0, target),
                serials: traceProgress.serials || []
            };
        });
    }

    const traceCount = Math.max(1, Math.ceil(doc.items / 10));
    const remainder = doc.items % 10;
    const splitIndex = Math.ceil(traceCount / 2);
    const traces = [];

    for (let i = 1; i <= traceCount; i++) {
        const traceId = `TML251119${String(i + 33).padStart(4, '0')}`;
        const target = i === traceCount && remainder !== 0 ? remainder : 10;
        const batch = i <= splitIndex ? 3325 : 3425;
        const traceProgress = progressByDoc[traceId] || { input: 0, serials: [] };

        traces.push({
            id: traceId,
            target,
            batch,
            input: Math.min(traceProgress.input || 0, target),
            serials: traceProgress.serials || []
        });
    }

    return traces;
}

function getDocTotalInputCountFromTrace(traces) {
    return traces.reduce((sum, item) => sum + (item.input || 0), 0);
}

function renderSelectedDocDashboard(doc) {
    const selectedDocInfo = document.getElementById('selectedDocInfo');
    if (!selectedDocInfo) return;

    const displayDocNo = document.getElementById('displayDocNo');
    const displaySkuCode = document.getElementById('displaySkuCode');
    const displaySkuDescription = document.getElementById('displaySkuDescription');
    const displayDocItems = document.getElementById('displayDocItems');
    const displayTotalInput = document.getElementById('displayTotalInput');
    const docProgressFill = document.getElementById('docProgressFill');
    const traceGrid = document.getElementById('traceGrid');
    const skuInfo = getSkuInfoByDocId(doc.id);
    const traces = buildTraceDataForDoc(doc);
    const totalInput = getDocTotalInputCountFromTrace(traces);
    const totalProgress = doc.items > 0 ? Math.min((totalInput / doc.items) * 100, 100) : 0;

    if (displayDocNo) displayDocNo.textContent = generateDisplayDocNo(doc.id);
    if (displaySkuCode) displaySkuCode.textContent = skuInfo.code;
    if (displaySkuDescription) displaySkuDescription.textContent = skuInfo.desc;
    if (displayDocItems) displayDocItems.textContent = doc.items;
    if (displayTotalInput) displayTotalInput.textContent = totalInput;
    if (docProgressFill) docProgressFill.style.width = `${totalProgress.toFixed(2)}%`;

    if (traceGrid) {
        traceGrid.innerHTML = traces.map(trace => {
            const percentage = trace.target > 0 ? ((trace.input / trace.target) * 100) : 0;
            return `
                <article class="trace-item">
                    <h3>TRACE ID: ${trace.id}</h3>
                    <p><strong>Batch Number:</strong> ${trace.batch}</p>
                    <p class="trace-progress-text">${trace.input} / ${trace.target} (${percentage.toFixed(2)}%)</p>
                    <div class="trace-progress">
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${percentage.toFixed(2)}%"></div>
                        </div>
                    </div>
                    <div class="trace-input-row">
                        <input type="text" class="trace-input-field" data-trace-id="${trace.id}" placeholder="Masukkan Serial Number" autocomplete="off">
                        <button class="trace-submit-btn" data-trace-id="${trace.id}">Submit SN</button>
                    </div>
                </article>
            `;
        }).join('');
    }

    attachTraceInputHandlers(doc);
}

function attachTraceInputHandlers(doc) {
    const traceButtons = document.querySelectorAll('.trace-submit-btn');
    const traceInputs = document.querySelectorAll('.trace-input-field');

    traceButtons.forEach(button => {
        button.addEventListener('click', function() {
            const traceId = this.dataset.traceId;
            const input = document.querySelector(`.trace-input-field[data-trace-id="${traceId}"]`);
            const serialNumber = input ? input.value.trim() : '';
            submitTraceInput(doc, traceId, serialNumber);
        });
    });

    traceInputs.forEach(input => {
        input.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                const traceId = this.dataset.traceId;
                const serialNumber = this.value.trim();
                submitTraceInput(doc, traceId, serialNumber);
            }
        });
    });
}

function submitTraceInput(doc, traceId, serialNumber) {
    if (!serialNumber) {
        showNotification('Masukkan serial number terlebih dahulu!', 'error');
        return;
    }

    if (serialNumber.length < 8) {
        showNotification('Serial number terlalu pendek! Minimal 8 karakter.', 'error');
        return;
    }

    const traces = buildTraceDataForDoc(doc);
    const selectedTrace = traces.find(trace => trace.id === traceId);
    if (!selectedTrace) return;

    if (selectedTrace.input >= selectedTrace.target) {
        showNotification(`Trace ${traceId} sudah mencapai target!`, 'error');
        return;
    }

    const traceProgressData = getTraceProgressData();
    if (!traceProgressData[doc.id]) {
        traceProgressData[doc.id] = {};
    }
    if (!traceProgressData[doc.id][traceId]) {
        traceProgressData[doc.id][traceId] = {
            input: 0,
            serials: [],
            batch: selectedTrace.batch,
            target: selectedTrace.target
        };
    }

    const existingSerial = traceProgressData[doc.id][traceId].serials.find(
        item => String(item.number).toLowerCase() === serialNumber.toLowerCase()
    );
    if (existingSerial) {
        showNotification(`Serial number ${serialNumber} sudah pernah diinput pada ${traceId}`, 'error');
        return;
    }

    traceProgressData[doc.id][traceId].input += 1;
    traceProgressData[doc.id][traceId].batch = selectedTrace.batch;
    traceProgressData[doc.id][traceId].target = selectedTrace.target;
    traceProgressData[doc.id][traceId].serials.push({
        number: serialNumber,
        timestamp: new Date().toISOString()
    });
    saveTraceProgressData(traceProgressData);

    const skuInfo = getSkuInfoByDocId(doc.id);
    saveSerialNumberInput(doc.id, serialNumber, skuInfo.code, String(selectedTrace.batch), traceId);
    showNotification(`Serial number ${serialNumber} berhasil disimpan ke ${traceId}`, 'success');
}

// Tambahkan tombol untuk input serial number
function addSerialNumberInputButton(doc) {
    const buttonContainer = document.querySelector('.button-container');
    if (!buttonContainer) return;
    
    // Hapus tombol lama jika ada
    const oldButton = document.getElementById('inputSNBtn');
    if (oldButton) oldButton.remove();
    
    // Buat tombol baru
    const inputSNBtn = document.createElement('button');
    inputSNBtn.id = 'inputSNBtn';
    inputSNBtn.className = 'btn-primary';
    inputSNBtn.innerHTML = '<i class="fas fa-keyboard"></i> Input Serial Number';
    inputSNBtn.style.marginLeft = '10px';
    inputSNBtn.style.backgroundColor = '#27ae60';
    
    inputSNBtn.addEventListener('click', function() {
        showNotification(`Membuka input serial number untuk ${doc.id}`, 'success');
        openSerialNumberInputModal(doc);
    });
    
    buttonContainer.appendChild(inputSNBtn);
}

// Modal untuk input serial number
function openSerialNumberInputModal(doc) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3><i class="fas fa-keyboard"></i> Input Serial Number</h3>
                <button class="modal-close">&times;</button>
            </div>
            <div class="modal-body">
                <p>Input serial number untuk dokumen: <strong>${doc.id}</strong></p>
                <div class="form-group">
                    <label for="serialNumber"><i class="fas fa-barcode"></i> Serial Number:</label>
                    <input type="text" id="serialNumber" placeholder="Masukkan serial number" autocomplete="off">
                </div>
                <div class="form-group">
                    <label for="skuCode"><i class="fas fa-tag"></i> SKU Code:</label>
                    <input type="text" id="skuCode" placeholder="Contoh: T=W=66=10030=03=06" autocomplete="off">
                </div>
                <div class="form-group">
                    <label for="batchNumber"><i class="fas fa-layer-group"></i> Batch Number:</label>
                    <input type="text" id="batchNumber" placeholder="Contoh: BATCH001" autocomplete="off">
                </div>
                <div class="info-box">
                    <i class="fas fa-info-circle"></i>
                    <p>Masukkan satu serial number per input. Tekan Enter atau tombol Simpan untuk menyimpan.</p>
                </div>
            </div>
            <div class="modal-footer">
                <button class="btn-secondary modal-cancel">Batal</button>
                <button class="btn-primary modal-save">
                    <i class="fas fa-save"></i> Simpan SN
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Tambahkan style untuk modal
    const style = document.createElement('style');
    style.textContent = `
        .modal {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 2000;
        }
        .modal-content {
            background: white;
            border-radius: 12px;
            width: 500px;
            max-width: 90%;
            max-height: 90vh;
            overflow-y: auto;
            box-shadow: 0 10px 30px rgba(0,0,0,0.3);
            animation: modalFadeIn 0.3s;
        }
        .modal-header {
            padding: 20px;
            border-bottom: 1px solid #e0e0e0;
            display: flex;
            justify-content: space-between;
            align-items: center;
            position: sticky;
            top: 0;
            background: white;
            z-index: 1;
        }
        .modal-header h3 {
            margin: 0;
            color: #2c3e50;
            display: flex;
            align-items: center;
            gap: 10px;
        }
        .modal-close {
            background: none;
            border: none;
            font-size: 24px;
            cursor: pointer;
            color: #7f8c8d;
            padding: 0;
            width: 30px;
            height: 30px;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .modal-close:hover {
            color: #e74c3c;
        }
        .modal-body {
            padding: 20px;
        }
        .modal-footer {
            padding: 20px;
            border-top: 1px solid #e0e0e0;
            display: flex;
            justify-content: flex-end;
            gap: 10px;
            position: sticky;
            bottom: 0;
            background: white;
        }
        @keyframes modalFadeIn {
            from { opacity: 0; transform: scale(0.9); }
            to { opacity: 1; transform: scale(1); }
        }
        @keyframes modalFadeOut {
            from { opacity: 1; transform: scale(1); }
            to { opacity: 0; transform: scale(0.9); }
        }
        .modal input {
            width: 100%;
            padding: 12px 15px;
            border: 2px solid #ddd;
            border-radius: 8px;
            font-size: 1rem;
            transition: border-color 0.3s;
        }
        .modal input:focus {
            outline: none;
            border-color: #3498db;
            box-shadow: 0 0 0 3px rgba(52, 152, 219, 0.2);
        }
        .modal .form-group {
            margin-bottom: 20px;
        }
        .modal .form-group label {
            display: block;
            margin-bottom: 8px;
            color: #2c3e50;
            font-weight: 600;
            display: flex;
            align-items: center;
            gap: 8px;
        }
    `;
    document.head.appendChild(style);
    
    // Event listeners untuk modal
    const closeBtn = modal.querySelector('.modal-close');
    const cancelBtn = modal.querySelector('.modal-cancel');
    const saveBtn = modal.querySelector('.modal-save');
    const serialInput = modal.querySelector('#serialNumber');
    const skuInput = modal.querySelector('#skuCode');
    const batchInput = modal.querySelector('#batchNumber');
    
    function closeModal() {
        modal.style.animation = 'modalFadeOut 0.3s';
        setTimeout(() => {
            modal.remove();
            style.remove();
        }, 300);
    }
    
    // Close modal when clicking outside
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            closeModal();
        }
    });
    
    // Close modal with Escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeModal();
        }
    });
    
    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);
    
    saveBtn.addEventListener('click', function() {
        const serialNumber = serialInput.value.trim();
        const skuCode = skuInput.value.trim() || 'T=W=66=10030=03=06';
        const batchNumber = batchInput.value.trim() || 'BATCH001';
        
        if (!serialNumber) {
            showNotification('Serial number tidak boleh kosong!', 'error');
            serialInput.focus();
            return;
        }
        
        if (!skuCode) {
            showNotification('SKU Code tidak boleh kosong!', 'error');
            skuInput.focus();
            return;
        }
        
        // Simpan data input
        saveSerialNumberInput(doc.id, serialNumber, skuCode, batchNumber);
        
        // Reset form
        serialInput.value = '';
        skuInput.value = '';
        batchInput.value = '';
        
        // Focus kembali ke input serial
        serialInput.focus();
        
        // Tampilkan notifikasi berhasil
        showNotification(`Serial number ${serialNumber} berhasil disimpan`, 'success');
    });
    
    // Save on Enter key in serial input
    serialInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            saveBtn.click();
        }
    });
    
    // Auto-focus serial input
    serialInput.focus();
}

const SERIAL_SYNC_ENDPOINT = '../api/save_serial.php';

function getPendingSerialSyncQueue() {
    return JSON.parse(localStorage.getItem('pendingSerialSyncQueue') || '[]');
}

function savePendingSerialSyncQueue(queue) {
    localStorage.setItem('pendingSerialSyncQueue', JSON.stringify(queue));
}

function enqueuePendingSerialSync(record) {
    const queue = getPendingSerialSyncQueue();
    queue.push(record);
    savePendingSerialSyncQueue(queue);
}

async function sendSerialToBackend(record) {
    try {
        const response = await fetch(SERIAL_SYNC_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(record)
        });

        if (response.status === 409) return true;
        if (!response.ok) return false;
        const payload = await response.json();
        return !!payload.success;
    } catch (error) {
        return false;
    }
}

async function flushPendingSerialSyncQueue() {
    const queue = getPendingSerialSyncQueue();
    if (!queue.length) return;

    const unsynced = [];
    for (const record of queue) {
        const ok = await sendSerialToBackend(record);
        if (!ok) unsynced.push(record);
    }
    savePendingSerialSyncQueue(unsynced);
}

// Simpan input serial number
function saveSerialNumberInput(docId, serialNumber, skuCode, batchNumber, traceId = null) {
    const data = getGlobalData();
    
    // Cari atau buat progress item untuk dokumen ini
    let progressItem = data.inputProgress.find(item => item.docId === docId);
    const targetDoc = data.documents.find(doc => doc.id === docId);
    
    if (!progressItem) {
        progressItem = {
            docId: docId,
            inputCount: 0,
            targetCount: targetDoc ? targetDoc.items : 100,
            serialNumbers: []
        };
        data.inputProgress.push(progressItem);
    }
    
    // Tambahkan serial number
    progressItem.inputCount++;
    progressItem.serialNumbers.push({
        number: serialNumber,
        sku: skuCode,
        batch: batchNumber,
        traceId: traceId,
        timestamp: new Date().toISOString()
    });
    
    // Simpan kembali ke localStorage
    saveGlobalData(data);

    // Sinkronisasi ke backend PHP/MySQL.
    const syncRecord = {
        docId,
        serialNumber,
        skuCode,
        batchNumber,
        traceId,
        timestamp: new Date().toISOString()
    };
    sendSerialToBackend(syncRecord).then(ok => {
        if (!ok) {
            enqueuePendingSerialSync(syncRecord);
            console.warn('Sinkron backend gagal, data masuk antrean retry.');
        }
    });
    
    // Update tampilan progress di halaman index
    updateProgressDisplay(docId);
    
    // Trigger event untuk update monitoring jika ada
    if (typeof window.updateMonitoringDashboard === 'function') {
        window.updateMonitoringDashboard();
    }
}

// Update progress display di halaman index
function updateProgressDisplay(docId) {
    const selectedDocInfo = document.getElementById('selectedDocInfo');
    if (!selectedDocInfo || selectedDocInfo.classList.contains('hidden')) return;

    const data = getGlobalData();
    const targetDoc = data.documents.find(doc => doc.id === docId);
    if (!targetDoc) return;

    renderSelectedDocDashboard(targetDoc);
}

// Handle changing document
function handleChangeDocument() {
    const docSelect = document.getElementById('docSelect');
    const selectDocBtn = document.getElementById('selectDocBtn');
    const selectedDocInfo = document.getElementById('selectedDocInfo');
    const traceGrid = document.getElementById('traceGrid');
    
    // Hide the selected document info
    selectedDocInfo.classList.add('hidden');
    
    // Reset the select and button
    docSelect.disabled = false;
    docSelect.value = '';
    selectDocBtn.disabled = false;
    selectDocBtn.innerHTML = '<i class="fas fa-check-circle"></i> Pilih Dokumen';

    if (traceGrid) traceGrid.innerHTML = '';
    
    // Reset selected doc in localStorage
    const data = getGlobalData();
    data.selectedDoc = null;
    saveGlobalData(data);
    
    // Show info message
    showNotification('Silakan pilih dokumen lain', 'info');
}

// ========== FUNGSI UNTUK MONITORING.HTML ==========

// Update current time in monitoring page
function updateCurrentTime() {
    const currentTimeElement = document.getElementById('current-time');
    if (!currentTimeElement) return;
    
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

// Animate progress circles in monitoring page
function animateProgressCircles() {
    const progressCircles = document.querySelectorAll('.circle');
    progressCircles.forEach(circle => {
        const percent = parseInt(circle.dataset.percent) || 0;
        circle.style.background = `conic-gradient(#3498db ${percent * 3.6}deg, #e0e0e0 0deg)`;
    });
}

// Refresh dashboard data in monitoring page
function refreshDashboard() {
    const refreshBtn = document.querySelector('.btn-refresh');
    if (!refreshBtn) return;
    
    // Show loading state
    const originalText = refreshBtn.innerHTML;
    refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Memperbarui...';
    refreshBtn.disabled = true;
    
    // Simulate API call delay
    setTimeout(() => {
        // Update monitoring dashboard with latest data
        updateMonitoringDashboard();
        
        // Update timestamp
        updateCurrentTime();
        
        // Restore button state
        refreshBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Refresh';
        refreshBtn.disabled = false;
        
        // Show success notification
        showNotification('Dashboard berhasil diperbarui!', 'success');
    }, 1000);
}

// Update monitoring dashboard dengan data real
function updateMonitoringDashboard() {
    const data = getGlobalData();
    
    // Hitung total statistik
    const totalTarget = data.documents.reduce((sum, doc) => sum + doc.items, 0);
    const totalInput = data.inputProgress.reduce((sum, item) => sum + item.inputCount, 0);
    const totalPercentage = totalTarget > 0 ? ((totalInput / totalTarget) * 100).toFixed(2) : 0;
    
    // Update global stats jika ada
    const targetElement = document.querySelector('.stat-card:nth-child(1) .stat-value');
    const inputElement = document.querySelector('.stat-card:nth-child(2) .stat-value');
    const percentageElement = document.querySelector('.stat-card:nth-child(3) .stat-value');
    const circleElement = document.querySelector('.stat-card:nth-child(3) .circle');
    
    if (targetElement) targetElement.textContent = totalTarget;
    if (inputElement) inputElement.textContent = totalInput;
    if (percentageElement) percentageElement.textContent = `${totalPercentage}%`;
    if (circleElement) {
        circleElement.dataset.percent = totalPercentage;
        circleElement.querySelector('span').textContent = `${totalPercentage}%`;
    }
    
    // Update detail table jika ada
    updateDetailTable();
    
    // Update progress per DOC NO jika ada
    updateDocNoProgress();
    
    // Update progress per SKU jika ada
    updateSKUProgress();
    
    // Update progress per Batch jika ada
    updateBatchProgress();
    
    // Update progress per TRACE ID jika ada
    updateTraceProgress();
    
    // Update SKU highlight jika ada
    updateSKUHighlight();
    
    // Animate circles
    animateProgressCircles();
}

// Update detail table
function updateDetailTable() {
    const tableBody = document.querySelector('.data-table tbody');
    if (!tableBody) return;
    
    const data = getGlobalData();
    
    // Hapus semua baris kecuali yang ada di thead
    const rows = tableBody.querySelectorAll('tr');
    rows.forEach(row => row.remove());
    
    // Tambahkan baris baru berdasarkan data
    data.documents.forEach(doc => {
        const progressItem = data.inputProgress.find(item => item.docId === doc.id);
        const inputCount = progressItem ? progressItem.inputCount : 0;
        const percentage = doc.items > 0 ? ((inputCount / doc.items) * 100).toFixed(2) : 0;
        
        // Tentukan SKU dari input yang ada
        let skuCode = 'TY W 99 10020 0248'; // Default
        if (progressItem && progressItem.serialNumbers.length > 0) {
            // Ambil SKU yang paling sering digunakan
            const skuCounts = {};
            progressItem.serialNumbers.forEach(sn => {
                skuCounts[sn.sku] = (skuCounts[sn.sku] || 0) + 1;
            });
            
            const mostCommonSku = Object.entries(skuCounts).sort((a, b) => b[1] - a[1])[0];
            skuCode = mostCommonSku ? mostCommonSku[0] : skuCode;
        }
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${doc.id}</td>
            <td>${skuCode}</td>
            <td>${inputCount}</td>
            <td>${doc.items}</td>
            <td>
                <div class="percentage-cell">
                    <span class="percentage-value">${percentage}%</span>
                    <div class="mini-progress">
                        <div class="mini-progress-fill" style="width: ${Math.min(percentage, 100)}%"></div>
                    </div>
                </div>
            </td>
            <td>
                <button class="btn-action btn-view">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn-action btn-export">
                    <i class="fas fa-download"></i>
                </button>
            </td>
        `;
        tableBody.appendChild(row);
    });
}

// Update progress per DOC NO
function updateDocNoProgress() {
    const docProgressContainer = document.querySelector('.section-card:nth-child(1)');
    if (!docProgressContainer) return;
    
    const data = getGlobalData();
    
    // Hapus item yang sudah ada (kecuali header)
    const existingItems = docProgressContainer.querySelectorAll('.doc-progress-item');
    existingItems.forEach(item => item.remove());
    
    // Ambil 3 dokumen dengan progress tertinggi
    const topDocs = data.documents.map(doc => {
        const progressItem = data.inputProgress.find(item => item.docId === doc.id);
        const progress = progressItem ? (progressItem.inputCount / doc.items * 100) : 0;
        return { ...doc, progress };
    })
    .sort((a, b) => b.progress - a.progress)
    .slice(0, 3);
    
    // Jika tidak ada data, tampilkan default
    if (topDocs.length === 0) {
        topDocs.push(
            { id: 'DOC001', name: 'DOC001', items: 100, progress: 0 },
            { id: 'DOC002', name: 'DOC002', items: 85, progress: 15 },
            { id: 'DOC003', name: 'DOC003', items: 88, progress: 25 }
        );
    }
    
    topDocs.forEach(doc => {
        const item = document.createElement('div');
        item.className = 'doc-progress-item';
        item.innerHTML = `
            <div class="doc-info">
                <div class="doc-label">LSN: ${doc.id.replace('DOC', '2546/2011/19')}</div>
                <div class="doc-label">QTY: ${doc.items}</div>
                <div class="progress-bar-container">
                    <div class="progress-label">Progress: <span>${doc.progress.toFixed(0)}%</span></div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${doc.progress}%"></div>
                    </div>
                </div>
            </div>
        `;
        docProgressContainer.appendChild(item);
    });
}

// Update progress per SKU
function updateSKUProgress() {
    const skuProgressContainer = document.querySelector('.section-card:nth-child(2)');
    if (!skuProgressContainer) return;
    
    const data = getGlobalData();
    
    // Hapus item yang sudah ada (kecuali header)
    const existingItems = skuProgressContainer.querySelectorAll('.sku-item');
    existingItems.forEach(item => item.remove());
    
    // Kumpulkan data per SKU
    const skuData = {};
    data.inputProgress.forEach(item => {
        item.serialNumbers.forEach(sn => {
            if (!skuData[sn.sku]) {
                skuData[sn.sku] = { input: 0, target: 100 }; // Default target 100
            }
            skuData[sn.sku].input++;
        });
    });
    
    // Ambil 3 SKU dengan progress tertinggi
    const topSkus = Object.entries(skuData)
        .map(([sku, data]) => ({
            sku,
            progress: (data.input / data.target * 100)
        }))
        .sort((a, b) => b.progress - a.progress)
        .slice(0, 3);
    
    // Jika tidak ada data, tampilkan default
    if (topSkus.length === 0) {
        topSkus.push(
            { sku: 'T=W=66=10030=03=06', progress: 45 },
            { sku: 'T=W=65=10030=03=06', progress: 30 },
            { sku: 'T=W=99=10020=02=48', progress: 60 }
        );
    }
    
    topSkus.forEach(item => {
        const skuItem = document.createElement('div');
        skuItem.className = 'sku-item';
        skuItem.innerHTML = `
            <div class="sku-code">${item.sku}</div>
            <div class="progress-bar-container">
                <div class="progress-label">Progress: <span>${item.progress.toFixed(0)}%</span></div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${item.progress}%"></div>
                </div>
            </div>
        `;
        skuProgressContainer.appendChild(skuItem);
    });
}

// Update progress per Batch
function updateBatchProgress() {
    const batchProgressContainer = document.querySelector('.section-card:nth-child(3)');
    if (!batchProgressContainer) return;
    
    const data = getGlobalData();
    
    // Hapus item yang sudah ada (kecuali header)
    const existingItems = batchProgressContainer.querySelectorAll('.batch-item');
    existingItems.forEach(item => item.remove());
    
    // Kumpulkan data per Batch
    const batchData = {};
    data.inputProgress.forEach(item => {
        item.serialNumbers.forEach(sn => {
            const batchKey = sn.batch || 'BATCH001';
            if (!batchData[batchKey]) {
                batchData[batchKey] = { input: 0, target: 100, sku: sn.sku };
            }
            batchData[batchKey].input++;
        });
    });
    
    // Ambil 2 batch dengan progress tertinggi
    const topBatches = Object.entries(batchData)
        .map(([batch, data]) => ({
            batch,
            sku: data.sku,
            progress: (data.input / data.target * 100)
        }))
        .sort((a, b) => b.progress - a.progress)
        .slice(0, 2);
    
    // Jika tidak ada data, tampilkan default
    if (topBatches.length === 0) {
        topBatches.push(
            { batch: 'BATCH001', sku: 'T=W=65=10030=03=06', progress: 75 },
            { batch: 'BATCH002', sku: 'T=W=66=10030=03=06', progress: 40 }
        );
    }
    
    topBatches.forEach(item => {
        const batchItem = document.createElement('div');
        batchItem.className = 'batch-item';
        batchItem.innerHTML = `
            <div class="batch-code">Batch: ${item.batch}</div>
            <div class="batch-info">
                <div class="batch-label">${item.sku}</div>
                <div class="progress-bar-container">
                    <div class="progress-label">Progress: <span>${item.progress.toFixed(0)}%</span></div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${item.progress}%"></div>
                    </div>
                </div>
            </div>
        `;
        batchProgressContainer.appendChild(batchItem);
    });
}

// Update progress per TRACE ID
function updateTraceProgress() {
    const traceProgressContainer = document.querySelector('.section-card:nth-child(4)');
    if (!traceProgressContainer) return;
    
    const data = getGlobalData();
    
    // Hapus item yang sudah ada (kecuali header)
    const existingItems = traceProgressContainer.querySelectorAll('.trace-item');
    existingItems.forEach(item => item.remove());
    
    // Ambil data trace dari serial numbers terbaru
    const recentTraces = [];
    data.inputProgress.forEach(item => {
        if (item.serialNumbers.length > 0) {
            // Ambil 2 serial number terbaru dari dokumen ini
            const recent = item.serialNumbers.slice(-2);
            recent.forEach(sn => {
                recentTraces.push({
                    traceId: `TRACE-${sn.number.substring(0, 8)}`,
                    sku: sn.sku,
                    progress: Math.floor(Math.random() * 30) + 70 // Random 70-100%
                });
            });
        }
    });
    
    // Ambil 2 trace terbaru
    const topTraces = recentTraces.slice(-2);
    
    // Jika tidak ada data, tampilkan default
    if (topTraces.length === 0) {
        topTraces.push(
            { traceId: 'TRACE-001', sku: 'T=W=65=10030=03=06', progress: 90 },
            { traceId: 'TRACE-002', sku: 'T=W=66=10030=03=06', progress: 55 }
        );
    }
    
    topTraces.forEach(item => {
        const traceItem = document.createElement('div');
        traceItem.className = 'trace-item';
        traceItem.innerHTML = `
            <div class="trace-header">
                <div class="trace-label">${item.traceId}</div>
                <div class="trace-code">${item.sku}</div>
            </div>
            <div class="progress-bar-container">
                <div class="progress-label">Progress: <span>${item.progress}%</span></div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${item.progress}%"></div>
                </div>
            </div>
        `;
        traceProgressContainer.appendChild(traceItem);
    });
}

// Update SKU highlight
function updateSKUHighlight() {
    const skuHighlight = document.querySelector('.sku-highlight');
    if (!skuHighlight) return;
    
    const data = getGlobalData();
    
    // Cari SKU dengan input terbanyak
    const skuData = {};
    data.inputProgress.forEach(item => {
        item.serialNumbers.forEach(sn => {
            if (!skuData[sn.sku]) {
                skuData[sn.sku] = 0;
            }
            skuData[sn.sku]++;
        });
    });
    
    let topSku = 'T=W=66=10030=03=06'; // Default
    let maxInput = 0;
    
    Object.entries(skuData).forEach(([sku, count]) => {
        if (count > maxInput) {
            maxInput = count;
            topSku = sku;
        }
    });
    
    // Update display
    const skuCodeElement = skuHighlight.querySelector('.sku-code-large span');
    const skuStats = skuHighlight.querySelectorAll('.sku-stat .stat-value');
    
    if (skuCodeElement) {
        skuCodeElement.textContent = topSku;
    }
    
    if (skuStats.length >= 3) {
        skuStats[0].textContent = '100'; // Total target
        skuStats[1].textContent = maxInput;
        skuStats[2].textContent = `${maxInput}%`;
    }
}

// ========== FUNGSI UNTUK DATA MANAGEMENT ==========

function normalizeHeaderName(header) {
    return String(header || '')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '');
}

function pickValueByHeader(row, candidateHeaders) {
    const normalizedCandidates = candidateHeaders.map(normalizeHeaderName);
    for (const [key, value] of Object.entries(row)) {
        if (normalizedCandidates.includes(normalizeHeaderName(key))) {
            return value;
        }
    }
    return '';
}

function parseQty(value) {
    const parsed = parseFloat(String(value || '').replace(/,/g, '.').replace(/[^0-9.]/g, ''));
    return Number.isFinite(parsed) ? parsed : 0;
}

function slugToDocId(docNo, index) {
    const base = String(docNo || '')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 24);
    const fallback = `DOC${String(index + 1).padStart(3, '0')}`;
    return base ? `DOC_${base}` : fallback;
}

function normalizeImportedRows(rows) {
    const grouped = new Map();
    let runningIndex = 0;

    rows.forEach(row => {
        const docNo = String(
            pickValueByHeader(row, ['DOCNO', 'DOC NO', 'DOCUMENT', 'DOCUMENT NO', 'DOC ID', 'DOCID'])
        ).trim();
        const skuCode = String(pickValueByHeader(row, ['SKU', 'SKU CODE', 'SKUCODE'])).trim();
        const skuDescription = String(
            pickValueByHeader(row, ['SKU DESCRIPTION', 'DESCRIPTION', 'SKU DESC', 'SKU DESCRIPTION'])
        ).trim();
        const traceId = String(pickValueByHeader(row, ['TRACE ID', 'TRACE', 'TRACEID'])).trim();
        const batchNumber = String(
            pickValueByHeader(row, ['BATCH NUMBER', 'BATCH', 'BATCH NO', 'BATCHNO'])
        ).trim();
        const qty = parseQty(pickValueByHeader(row, ['QTY', 'TOTAL QTY', 'QTY TARGET', 'TOTAL']));

        if (!docNo) return;
        if (!grouped.has(docNo)) {
            grouped.set(docNo, {
                id: slugToDocId(docNo, runningIndex++),
                docNo,
                skuCode,
                skuDescription,
                totalQty: 0,
                traces: []
            });
        }

        const targetDoc = grouped.get(docNo);
        if (!targetDoc.skuCode && skuCode) targetDoc.skuCode = skuCode;
        if (!targetDoc.skuDescription && skuDescription) targetDoc.skuDescription = skuDescription;

        if (traceId) {
            const existingTrace = targetDoc.traces.find(item => item.id === traceId);
            if (!existingTrace) {
                targetDoc.traces.push({
                    id: traceId,
                    batch: batchNumber || '-',
                    target: qty
                });
            } else if (qty > 0) {
                existingTrace.target += qty;
            }
        }

        targetDoc.totalQty += qty;
    });

    const normalized = Array.from(grouped.values());
    normalized.forEach(doc => {
        const traceTotal = doc.traces.reduce((sum, trace) => sum + (Number(trace.target) || 0), 0);
        if ((!doc.totalQty || doc.totalQty <= 0) && traceTotal > 0) {
            doc.totalQty = traceTotal;
        }
    });
    return normalized;
}

function parseCsvText(csvText) {
    const lines = String(csvText || '')
        .split(/\r?\n/)
        .filter(line => line.trim() !== '');
    if (lines.length < 2) return [];

    const splitCsvLine = line => {
        const values = [];
        let current = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"' && line[i + 1] === '"') {
                current += '"';
                i++;
                continue;
            }
            if (char === '"') {
                inQuotes = !inQuotes;
                continue;
            }
            if (char === ',' && !inQuotes) {
                values.push(current.trim());
                current = '';
                continue;
            }
            current += char;
        }
        values.push(current.trim());
        return values;
    };

    const headers = splitCsvLine(lines[0]);
    return lines.slice(1).map(line => {
        const values = splitCsvLine(line);
        const row = {};
        headers.forEach((header, index) => {
            row[header] = values[index] || '';
        });
        return row;
    });
}

function downloadMasterTemplate() {
    const templateContent = [
        'DOCNO,SKU,SKU Description,TRACE ID,Batch Number,QTY',
        'LSHASN251119001,TY-W-99-10020-0248,WL ID 10.00R20 18PR (149/146F) CB332 TT,TML2511190034,3325,9',
        'LSHASN251119001,TY-W-99-10020-0248,WL ID 10.00R20 18PR (149/146F) CB332 TT,TML2511190035,3325,10',
        'LSHASN251119002,T=W=66=10030=03=06,TL ID 11.00R20 16PR (152/148K) CB335,TML2511190036,3425,25'
    ].join('\n');
    const blob = new Blob([templateContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'master_data_template.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
}

function renderMasterDataFilterOptions() {
    const filterSelect = document.getElementById('masterDocFilter');
    if (!filterSelect) return;

    const masterDocs = getMasterDocuments();
    filterSelect.innerHTML = '<option value="">Semua Document</option>';
    masterDocs.forEach(doc => {
        const option = document.createElement('option');
        option.value = doc.id;
        option.textContent = doc.docNo || doc.id;
        filterSelect.appendChild(option);
    });
}

function renderMasterDataTable(docIdFilter = '') {
    const tbody = document.getElementById('masterDataTableBody');
    if (!tbody) return;

    const masterDocs = getMasterDocuments();
    const docsToRender = docIdFilter
        ? masterDocs.filter(doc => doc.id === docIdFilter)
        : masterDocs;

    if (!docsToRender.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="dm-empty-row">Belum ada data import.</td></tr>';
        return;
    }

    tbody.innerHTML = docsToRender.map(doc => {
        const traceCount = Array.isArray(doc.traces) ? doc.traces.length : 0;
        const totalQty = Number(doc.totalQty || 0);
        return `
            <tr>
                <td>${doc.docNo || doc.id}</td>
                <td>${doc.skuCode || '-'}</td>
                <td>${doc.skuDescription || '-'}</td>
                <td>${traceCount}</td>
                <td>${totalQty}</td>
                <td>
                    <div class="dm-actions">
                        <button class="dm-action-btn dm-action-view" data-doc-action="detail" data-doc-id="${doc.id}">Lihat Detail</button>
                        <button class="dm-action-btn dm-action-delete" data-doc-action="delete" data-doc-id="${doc.id}">Hapus</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function showMasterDocumentDetail(docId) {
    const targetDoc = getMasterDocuments().find(doc => doc.id === docId);
    if (!targetDoc) {
        showNotification('Document tidak ditemukan.', 'error');
        return;
    }
    const tracePreview = (targetDoc.traces || [])
        .slice(0, 6)
        .map(item => `${item.id} (${item.target || 0})`)
        .join(', ');
    const detailMessage = `DOC: ${targetDoc.docNo || targetDoc.id}\nSKU: ${targetDoc.skuCode || '-'}\nTotal QTY: ${targetDoc.totalQty || 0}\nTrace: ${tracePreview || '-'}`;
    alert(detailMessage);
}

function deleteMasterDocument(docId) {
    const docs = getMasterDocuments();
    const targetDoc = docs.find(doc => doc.id === docId);
    if (!targetDoc) return;
    if (!confirm(`Hapus data document ${targetDoc.docNo || targetDoc.id}?`)) return;

    const updated = docs.filter(doc => doc.id !== docId);
    saveMasterDocuments(updated);
    renderMasterDataFilterOptions();
    const filterSelect = document.getElementById('masterDocFilter');
    const selectedFilter = filterSelect ? filterSelect.value : '';
    renderMasterDataTable(selectedFilter);
    showNotification('Data document berhasil dihapus.', 'success');
}

function initializeDataManagementPage() {
    const fileInput = document.getElementById('masterFileInput');
    const importButton = document.getElementById('importMasterBtn');
    const downloadButton = document.getElementById('downloadTemplateBtn');
    const filterSelect = document.getElementById('masterDocFilter');
    const tableBody = document.getElementById('masterDataTableBody');

    if (!fileInput || !importButton || !downloadButton || !filterSelect || !tableBody) return;

    renderMasterDataFilterOptions();
    renderMasterDataTable();

    downloadButton.addEventListener('click', downloadMasterTemplate);
    filterSelect.addEventListener('change', function() {
        renderMasterDataTable(this.value);
    });

    importButton.addEventListener('click', function() {
        const selectedFile = fileInput.files && fileInput.files[0];
        if (!selectedFile) {
            showNotification('Pilih file terlebih dahulu.', 'error');
            return;
        }

        const extension = selectedFile.name.split('.').pop().toLowerCase();
        const reader = new FileReader();

        reader.onload = event => {
            try {
                let rawRows = [];
                if (extension === 'csv') {
                    rawRows = parseCsvText(event.target.result);
                } else {
                    if (typeof XLSX === 'undefined') {
                        showNotification('Library pembaca Excel tidak tersedia.', 'error');
                        return;
                    }
                    const workbook = XLSX.read(event.target.result, { type: 'array' });
                    const firstSheetName = workbook.SheetNames[0];
                    if (!firstSheetName) {
                        showNotification('Sheet tidak ditemukan di file Excel.', 'error');
                        return;
                    }
                    rawRows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheetName], { defval: '' });
                }

                const normalizedDocs = normalizeImportedRows(rawRows);
                if (!normalizedDocs.length) {
                    showNotification('Data import kosong atau format kolom tidak sesuai.', 'error');
                    return;
                }

                saveMasterDocuments(normalizedDocs);
                renderMasterDataFilterOptions();
                if (filterSelect) filterSelect.value = '';
                renderMasterDataTable();
                initializeDocumentSelect();
                showNotification(`${normalizedDocs.length} document berhasil diimpor.`, 'success');
            } catch (error) {
                showNotification(`Gagal import file: ${error.message}`, 'error');
            }
        };

        if (extension === 'csv') {
            reader.readAsText(selectedFile);
        } else {
            reader.readAsArrayBuffer(selectedFile);
        }
    });

    tableBody.addEventListener('click', event => {
        const button = event.target.closest('[data-doc-action]');
        if (!button) return;
        const action = button.getAttribute('data-doc-action');
        const docId = button.getAttribute('data-doc-id');
        if (action === 'detail') showMasterDocumentDetail(docId);
        if (action === 'delete') deleteMasterDocument(docId);
    });
}

// ========== EVENT LISTENERS & INITIALIZATION ==========

// Initialize mobile menu functionality
function initializeMobileMenu() {
    const mobileMenuToggle = document.querySelector('.mobile-menu-toggle');
    const sidebar = document.querySelector('.sidebar');
    
    if (!mobileMenuToggle || !sidebar) return;
    
    mobileMenuToggle.addEventListener('click', () => {
        sidebar.classList.toggle('mobile-open');
    });
    
    // Close mobile menu when clicking outside on mobile
    document.addEventListener('click', (e) => {
        if (window.innerWidth <= 1024) {
            if (!sidebar.contains(e.target) && !mobileMenuToggle.contains(e.target)) {
                sidebar.classList.remove('mobile-open');
            }
        }
    });
}

// Initialize menu item clicks
function initializeMenuItems() {
    const menuItems = document.querySelectorAll('.menu-item:not(.logout)');
    menuItems.forEach(item => {
        item.addEventListener('click', (e) => {
            // Close mobile menu after selection
            if (window.innerWidth <= 1024) {
                const sidebar = document.querySelector('.sidebar');
                if (sidebar) {
                    sidebar.classList.remove('mobile-open');
                }
            }
            
            // Update active state
            menuItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');
        });
    });
}

// Initialize logout button
function initializeLogoutButton() {
    const logoutBtn = document.querySelector('.menu-item.logout');
    if (!logoutBtn) return;
    
    logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if (confirm('Apakah Anda yakin ingin logout?')) {
            // Clear session data
            localStorage.removeItem('selectedDoc');
            showNotification('Logout berhasil!', 'success');
            
            // Redirect to login page (in real application)
            // setTimeout(() => window.location.href = 'login.html', 1000);
        }
    });
}

// Initialize notification button
function initializeNotificationButton() {
    const notificationBtn = document.querySelector('.btn-notification');
    if (!notificationBtn) return;
    
    notificationBtn.addEventListener('click', () => {
        showNotification('Anda memiliki 3 notifikasi baru', 'info');
    });
}

// Initialize help button
function initializeHelpButton() {
    const helpBtn = document.querySelector('.btn-help');
    if (!helpBtn) return;
    
    helpBtn.addEventListener('click', () => {
        showNotification('Bantuan: Hubungi administrator di ext. 1234', 'info');
    });
}

// Initialize page based on current page
function initializePage() {
    syncDocumentsFromMasterData();

    // Initialize mobile menu
    initializeMobileMenu();
    
    // Initialize menu items
    initializeMenuItems();
    
    // Initialize buttons
    initializeLogoutButton();
    initializeNotificationButton();
    initializeHelpButton();
    
    // Check which page we're on
    const isIndexPage = document.getElementById('docSelect');
    const isMonitoringPage = document.querySelector('.global-stats');
    const isDataManagementPage = document.getElementById('masterDataTableBody');
    
    if (isIndexPage) {
        // Initialize index page
        initializeDocumentSelect();
        
        // Set up event listeners for index page
        const selectDocBtn = document.getElementById('selectDocBtn');
        const changeDocBtn = document.getElementById('changeDocBtn');
        const docSelect = document.getElementById('docSelect');
        
        if (selectDocBtn) {
            selectDocBtn.addEventListener('click', handleDocumentSelect);
        }
        
        if (changeDocBtn) {
            changeDocBtn.addEventListener('click', handleChangeDocument);
        }
        
        if (docSelect) {
            docSelect.addEventListener('change', function() {
                const selectDocBtn = document.getElementById('selectDocBtn');
                if (selectDocBtn) {
                    selectDocBtn.style.opacity = this.value ? '1' : '0.7';
                }
            });
            
            // Trigger initial state
            docSelect.dispatchEvent(new Event('change'));
        }
        
        // Jangan tampilkan data otomatis sebelum user klik "Pilih Dokumen".
        const data = getGlobalData();
        data.selectedDoc = null;
        saveGlobalData(data);
    }
    
    if (isMonitoringPage) {
        // Initialize monitoring page
        updateCurrentTime();
        updateMonitoringDashboard();
        animateProgressCircles();
        
        // Set up auto-refresh every 30 seconds
        setInterval(updateMonitoringDashboard, 30000);
        setInterval(updateCurrentTime, 60000);
        
        // Set up refresh button
        const refreshBtn = document.querySelector('.btn-refresh');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', refreshDashboard);
        }
        
        // Set up action buttons in table
        document.addEventListener('click', function(e) {
            if (e.target.closest('.btn-view')) {
                const row = e.target.closest('tr');
                const docNo = row.cells[0].textContent;
                showNotification(`Melihat detail untuk ${docNo}`, 'info');
            }
            
            if (e.target.closest('.btn-export')) {
                const row = e.target.closest('tr');
                const docNo = row.cells[0].textContent;
                showNotification(`Mengekspor data untuk ${docNo}`, 'info');
            }
        });
        
        // Make updateMonitoringDashboard available globally
        window.updateMonitoringDashboard = updateMonitoringDashboard;
    }

    if (isDataManagementPage) {
        initializeDataManagementPage();
    }
    
    // Add CSS animations for notifications
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOut {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
        }
        .progress-summary {
            margin-top: 20px;
            padding: 15px;
            background: #f8f9fa;
            border-radius: 8px;
            border-left: 4px solid #3498db;
        }
        .progress-summary h4 {
            margin-bottom: 15px;
            color: #2c3e50;
            display: flex;
            align-items: center;
            gap: 10px;
        }
        .progress-stats {
            display: flex;
            justify-content: space-between;
            margin-bottom: 15px;
        }
        .stat {
            display: flex;
            flex-direction: column;
            align-items: center;
        }
        .stat-label {
            font-size: 0.9rem;
            color: #7f8c8d;
        }
        .stat-value {
            font-size: 1.2rem;
            font-weight: bold;
            color: #2c3e50;
        }
        .progress-bar-container {
            margin: 10px 0;
        }
        .progress-bar {
            height: 10px;
            background-color: #ecf0f1;
            border-radius: 5px;
            overflow: hidden;
        }
        .progress-fill {
            height: 100%;
            background: linear-gradient(90deg, #3498db, #2ecc71);
            border-radius: 5px;
            transition: width 0.5s ease;
        }
        .recent-inputs {
            margin-top: 15px;
        }
        .recent-inputs h5 {
            margin-bottom: 10px;
            color: #2c3e50;
        }
        .recent-inputs ul {
            list-style: none;
            padding-left: 0;
        }
        .recent-inputs li {
            padding: 5px 0;
            border-bottom: 1px solid #eee;
            font-family: 'Courier New', monospace;
            font-size: 0.9rem;
        }
        .recent-inputs li:last-child {
            border-bottom: none;
        }
    `;
    document.head.appendChild(style);

    // Coba sinkronkan ulang data antrean ke backend.
    flushPendingSerialSyncQueue();
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', initializePage);

// Make functions available globally for cross-page communication
window.saveSerialNumberInput = saveSerialNumberInput;
window.updateMonitoringDashboard = updateMonitoringDashboard;
window.showNotification = showNotification;
