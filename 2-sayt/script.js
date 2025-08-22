// Car Inspection Tracking System JavaScript

class InspectionTracker {
    constructor() {
        this.inspections = [];
        this.currentEditId = null;
        this.init();
    }

    init() {
        this.loadFromStorage();
        this.bindEvents();
        this.renderTable();
        this.updateStats();
    }

    // Event Binding
    bindEvents() {
        // Form submission
        document.getElementById('inspectionForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleFormSubmit();
        });

        // Cancel button
        document.getElementById('cancelBtn').addEventListener('click', () => {
            this.resetForm();
        });

        // Search input
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.handleSearch(e.target.value);
        });

        // Filter controls
        document.getElementById('resultFilter').addEventListener('change', () => {
            this.applyFilters();
        });

        document.getElementById('dateFilter').addEventListener('change', () => {
            this.applyFilters();
        });

        // Clear filters button
        document.getElementById('clearFilters').addEventListener('click', () => {
            this.clearFilters();
        });

        // Modal events
        document.getElementById('confirmYes').addEventListener('click', () => {
            this.confirmAction();
        });

        document.getElementById('confirmNo').addEventListener('click', () => {
            this.hideModal();
        });

        // Close modal when clicking outside
        document.getElementById('confirmModal').addEventListener('click', (e) => {
            if (e.target.id === 'confirmModal') {
                this.hideModal();
            }
        });
    }

    // Form Handling
    handleFormSubmit() {
        const formData = this.getFormData();
        
        if (!this.validateForm(formData)) {
            return;
        }

        if (this.currentEditId) {
            this.updateInspection(this.currentEditId, formData);
        } else {
            this.addInspection(formData);
        }

        this.resetForm();
        this.saveToStorage();
        this.renderTable();
        this.updateStats();
        this.showSuccessMessage();
    }

    getFormData() {
        return {
            make: document.getElementById('make').value.trim(),
            model: document.getElementById('model').value.trim(),
            year: parseInt(document.getElementById('year').value),
            licensePlate: document.getElementById('licensePlate').value.trim().toUpperCase(),
            inspectionDate: document.getElementById('inspectionDate').value,
            result: document.getElementById('result').value,
            notes: document.getElementById('notes').value.trim()
        };
    }

    validateForm(data) {
        // Check required fields
        if (!data.make || !data.model || !data.year || !data.licensePlate || 
            !data.inspectionDate || !data.result) {
            this.showError('Barcha majburiy maydonlarni to\'ldiring!');
            return false;
        }

        // Check year range
        const currentYear = new Date().getFullYear();
        if (data.year < 1900 || data.year > currentYear + 1) {
            this.showError('Ishlab chiqarilgan yil noto\'g\'ri!');
            return false;
        }

        // Check license plate format (basic validation)
        if (data.licensePlate.length < 5) {
            this.showError('Davlat raqami noto\'g\'ri formatda!');
            return false;
        }

        // Check for duplicate license plate (except when editing)
        const existingInspection = this.inspections.find(inspection => 
            inspection.licensePlate === data.licensePlate && 
            inspection.id !== this.currentEditId
        );

        if (existingInspection) {
            this.showError('Bu davlat raqami allaqachon mavjud!');
            return false;
        }

        return true;
    }

    // CRUD Operations
    addInspection(data) {
        const inspection = {
            id: this.generateId(),
            ...data,
            createdAt: new Date().toISOString()
        };
        
        this.inspections.unshift(inspection);
    }

    updateInspection(id, data) {
        const index = this.inspections.findIndex(inspection => inspection.id === id);
        if (index !== -1) {
            this.inspections[index] = {
                ...this.inspections[index],
                ...data,
                updatedAt: new Date().toISOString()
            };
        }
    }

    deleteInspection(id) {
        this.inspections = this.inspections.filter(inspection => inspection.id !== id);
        this.saveToStorage();
        this.renderTable();
        this.updateStats();
    }

    // Utility Functions
    generateId() {
        return 'inspection_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    resetForm() {
        document.getElementById('inspectionForm').reset();
        this.currentEditId = null;
        document.getElementById('submitBtn').textContent = 'Saqlash';
        document.getElementById('submitBtn').className = 'btn btn-primary';
    }

    // Storage Functions
    saveToStorage() {
        try {
            localStorage.setItem('carInspections', JSON.stringify(this.inspections));
        } catch (error) {
            console.error('Ma\'lumotlarni saqlashda xatolik:', error);
            this.showError('Ma\'lumotlarni saqlashda xatolik yuz berdi!');
        }
    }

    loadFromStorage() {
        try {
            const stored = localStorage.getItem('carInspections');
            if (stored) {
                this.inspections = JSON.parse(stored);
            }
        } catch (error) {
            console.error('Ma\'lumotlarni yuklashda xatolik:', error);
            this.inspections = [];
        }
    }

    // Rendering Functions
    renderTable() {
        const tbody = document.getElementById('inspectionsTableBody');
        const noDataMessage = document.getElementById('noDataMessage');
        
        if (this.inspections.length === 0) {
            tbody.innerHTML = '';
            noDataMessage.style.display = 'block';
            return;
        }

        noDataMessage.style.display = 'none';
        
        tbody.innerHTML = this.inspections.map(inspection => `
            <tr class="fade-in">
                <td>${inspection.id.split('_')[1]}</td>
                <td>${this.escapeHtml(inspection.make)}</td>
                <td>${this.escapeHtml(inspection.model)}</td>
                <td>${inspection.year}</td>
                <td><strong>${this.escapeHtml(inspection.licensePlate)}</strong></td>
                <td>${this.formatDate(inspection.inspectionDate)}</td>
                <td>
                    <span class="status-${inspection.result === 'O\'tdi' ? 'passed' : 'failed'}">
                        ${inspection.result}
                    </span>
                </td>
                <td>${this.escapeHtml(inspection.notes) || '-'}</td>
                <td>
                    <button class="btn btn-edit" onclick="tracker.editInspection('${inspection.id}')">
                        Tahrirlash
                    </button>
                    <button class="btn btn-delete" onclick="tracker.confirmDelete('${inspection.id}')">
                        O'chirish
                    </button>
                </td>
            </tr>
        `).join('');
    }

    // Edit and Delete Functions
    editInspection(id) {
        const inspection = this.inspections.find(item => item.id === id);
        if (!inspection) return;

        // Fill form with inspection data
        document.getElementById('make').value = inspection.make;
        document.getElementById('model').value = inspection.model;
        document.getElementById('year').value = inspection.year;
        document.getElementById('licensePlate').value = inspection.licensePlate;
        document.getElementById('inspectionDate').value = inspection.inspectionDate;
        document.getElementById('result').value = inspection.result;
        document.getElementById('notes').value = inspection.notes || '';

        // Update form state
        this.currentEditId = id;
        document.getElementById('submitBtn').textContent = 'Yangilash';
        document.getElementById('submitBtn').className = 'btn btn-secondary';

        // Scroll to form
        document.querySelector('.form-section').scrollIntoView({ 
            behavior: 'smooth', 
            block: 'start' 
        });
    }

    confirmDelete(id) {
        this.pendingDeleteId = id;
        const inspection = this.inspections.find(item => item.id === id);
        
        document.getElementById('confirmMessage').textContent = 
            `"${inspection.make} ${inspection.model} (${inspection.licensePlate})" ko'rik ma'lumotini o'chirishni xohlaysizmi?`;
        
        this.showModal();
    }

    confirmAction() {
        if (this.pendingDeleteId) {
            this.deleteInspection(this.pendingDeleteId);
            this.pendingDeleteId = null;
        }
        this.hideModal();
    }

    // Search and Filter Functions
    handleSearch(searchTerm) {
        this.currentSearchTerm = searchTerm.toLowerCase();
        this.applyFilters();
    }

    applyFilters() {
        const resultFilter = document.getElementById('resultFilter').value;
        const dateFilter = document.getElementById('dateFilter').value;
        const searchTerm = this.currentSearchTerm || '';

        let filtered = [...this.inspections];

        // Apply search filter
        if (searchTerm) {
            filtered = filtered.filter(inspection => 
                inspection.make.toLowerCase().includes(searchTerm) ||
                inspection.model.toLowerCase().includes(searchTerm) ||
                inspection.licensePlate.toLowerCase().includes(searchTerm)
            );
        }

        // Apply result filter
        if (resultFilter) {
            filtered = filtered.filter(inspection => inspection.result === resultFilter);
        }

        // Apply date filter
        if (dateFilter) {
            const now = new Date();
            filtered = filtered.filter(inspection => {
                const inspectionDate = new Date(inspection.inspectionDate);
                
                switch (dateFilter) {
                    case 'today':
                        return this.isSameDay(inspectionDate, now);
                    case 'week':
                        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                        return inspectionDate >= weekAgo;
                    case 'month':
                        return inspectionDate.getMonth() === now.getMonth() && 
                               inspectionDate.getFullYear() === now.getFullYear();
                    case 'year':
                        return inspectionDate.getFullYear() === now.getFullYear();
                    default:
                        return true;
                }
            });
        }

        // Temporarily replace inspections for rendering
        const originalInspections = this.inspections;
        this.inspections = filtered;
        this.renderTable();
        this.updateStats();
        this.inspections = originalInspections;
    }

    clearFilters() {
        document.getElementById('searchInput').value = '';
        document.getElementById('resultFilter').value = '';
        document.getElementById('dateFilter').value = '';
        this.currentSearchTerm = '';
        this.renderTable();
        this.updateStats();
    }

    // Statistics Functions
    updateStats() {
        const total = this.inspections.length;
        const passed = this.inspections.filter(inspection => inspection.result === 'O\'tdi').length;
        const failed = total - passed;

        document.getElementById('totalCount').textContent = `Jami: ${total}`;
        document.getElementById('passedCount').textContent = `O'tdi: ${passed}`;
        document.getElementById('failedCount').textContent = `O'tmadi: ${failed}`;
    }

    // Modal Functions
    showModal() {
        document.getElementById('confirmModal').style.display = 'flex';
    }

    hideModal() {
        document.getElementById('confirmModal').style.display = 'none';
    }

    // Utility Functions
    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('uz-UZ', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        });
    }

    isSameDay(date1, date2) {
        return date1.getDate() === date2.getDate() &&
               date1.getMonth() === date2.getMonth() &&
               date1.getFullYear() === date2.getFullYear();
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Notification Functions
    showSuccessMessage() {
        this.showNotification('Ma\'lumot muvaffaqiyatli saqlandi!', 'success');
    }

    showError(message) {
        this.showNotification(message, 'error');
    }

    showNotification(message, type) {
        // Remove existing notifications
        const existing = document.querySelector('.notification');
        if (existing) {
            existing.remove();
        }

        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <span>${message}</span>
                <button class="notification-close">&times;</button>
            </div>
        `;

        // Add styles
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 1001;
            background: ${type === 'success' ? 'linear-gradient(135deg, #51cf66 0%, #40c057 100%)' : 'linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%)'};
            color: white;
            padding: 15px 20px;
            border-radius: 10px;
            box-shadow: 0 5px 20px rgba(0, 0, 0, 0.2);
            animation: slideInRight 0.3s ease;
            max-width: 300px;
        `;

        // Add animation styles
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideInRight {
                from {
                    opacity: 0;
                    transform: translateX(100%);
                }
                to {
                    opacity: 1;
                    transform: translateX(0);
                }
            }
            .notification-content {
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 10px;
            }
            .notification-close {
                background: none;
                border: none;
                color: white;
                font-size: 18px;
                cursor: pointer;
                padding: 0;
                width: 20px;
                height: 20px;
                display: flex;
                align-items: center;
                justify-content: center;
            }
        `;
        document.head.appendChild(style);

        // Add to page
        document.body.appendChild(notification);

        // Add close functionality
        notification.querySelector('.notification-close').addEventListener('click', () => {
            notification.remove();
        });

        // Auto remove after 3 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 3000);
    }

    // Export/Import Functions (Bonus feature)
    exportData() {
        const dataStr = JSON.stringify(this.inspections, null, 2);
        const dataBlob = new Blob([dataStr], {type: 'application/json'});
        
        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = `car_inspections_${new Date().toISOString().split('T')[0]}.json`;
        link.click();
    }

    importData(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedData = JSON.parse(e.target.result);
                if (Array.isArray(importedData)) {
                    this.inspections = importedData;
                    this.saveToStorage();
                    this.renderTable();
                    this.updateStats();
                    this.showSuccessMessage();
                } else {
                    this.showError('Noto\'g\'ri fayl formati!');
                }
            } catch (error) {
                this.showError('Faylni o\'qishda xatolik yuz berdi!');
            }
        };
        reader.readAsText(file);
    }
}

// Initialize the application
let tracker;

document.addEventListener('DOMContentLoaded', () => {
    tracker = new InspectionTracker();
    
    // Add keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        // Ctrl+N for new inspection
        if (e.ctrlKey && e.key === 'n') {
            e.preventDefault();
            document.getElementById('make').focus();
        }
        
        // Escape to cancel form
        if (e.key === 'Escape') {
            tracker.resetForm();
            tracker.hideModal();
        }
    });
});

// Add some sample data for demonstration (optional)
function addSampleData() {
    const sampleInspections = [
        {
            id: 'sample_1',
            make: 'Toyota',
            model: 'Camry',
            year: 2018,
            licensePlate: '01 A 123 AA',
            inspectionDate: '2025-08-15',
            result: 'O\'tdi',
            notes: 'Hech qanday muammo yo\'q',
            createdAt: new Date().toISOString()
        },
        {
            id: 'sample_2',
            make: 'Chevrolet',
            model: 'Lacetti',
            year: 2015,
            licensePlate: '01 B 456 BB',
            inspectionDate: '2025-08-10',
            result: 'O\'tmadi',
            notes: 'Tormoz tizimida muammo',
            createdAt: new Date().toISOString()
        }
    ];
    
    if (tracker && tracker.inspections.length === 0) {
        tracker.inspections = sampleInspections;
        tracker.saveToStorage();
        tracker.renderTable();
        tracker.updateStats();
    }
}

