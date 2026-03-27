/**
 * Sistem Kehadiran Mahasiswa - JavaScript Core
 * Versi: 2.0
 * Fitur: Real-time, LocalStorage, Search, Modal, Notifications
 */

// ============================================
// GLOBAL STATE & CONFIGURATION
// ============================================
class AttendanceSystem {
    constructor() {
        this.students = [];
        this.attendanceRecords = [];
        this.currentUser = {
            nim: '202310101',
            name: 'Rizky Maulana',
            program: 'Teknik Informatika'
        };
        this.stats = {
            total: 0,
            hadir: 0,
            alpha: 0,
            sakit: 0,
            izin: 0
        };
        
        this.init();
    }

    // ============================================
    // INITIALIZATION
    // ============================================
    init() {
        this.loadData();
        this.bindEvents();
        this.updateStats();
        this.renderAttendanceTable();
        this.startRealTimeUpdates();
        this.showWelcomeMessage();
    }

    // ============================================
    // EVENT BINDERS
    // ============================================
    bindEvents() {
        // Quick action buttons
        document.querySelectorAll('.action-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleQuickAction(e));
        });

        // Table detail buttons
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('table-btn')) {
                this.showAttendanceDetail(e.target.dataset.id);
            }
        });

        // Modal close
        document.querySelector('.modal-btn')?.addEventListener('click', () => this.closeModal());

        // Search functionality
        const searchBox = document.querySelector('.search-box');
        if (searchBox) {
            searchBox.addEventListener('input', (e) => this.searchTable(e.target.value));
        }

        // ESC key to close modal
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.closeModal();
        });
    }

    // ============================================
    // ABSENSI CORE FUNCTIONS
    // ============================================
    async handleQuickAction(event) {
        const status = event.target.dataset.status || event.target.textContent.trim().split(' ')[1];
        const course = await this.getTodayCourse();
        
        const attendance = {
            id: Date.now(),
            nim: this.currentUser.nim,
            name: this.currentUser.name,
            date: new Date().toISOString().split('T')[0],
            time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
            course: course.name,
            lecturer: course.lecturer,
            status: status.toLowerCase(),
            timestamp: Date.now()
        };

        // Show loading
        this.showLoading(event.target);

        // Simulate API call
        await this.simulateApiCall(1500);

        // Save attendance
        this.saveAttendance(attendance);
        this.updateStats();

        // Show success modal
        this.showSuccessModal(attendance);

        // Hide loading
        this.hideLoading(event.target);
    }

    async simulateApiCall(delay = 1000) {
        return new Promise(resolve => setTimeout(resolve, delay));
    }

    saveAttendance(record) {
        this.attendanceRecords.unshift(record);
        localStorage.setItem('attendanceRecords', JSON.stringify(this.attendanceRecords.slice(0, 100))); // Keep last 100
        this.updateStats();
        this.renderAttendanceTable();
    }

    // ============================================
    // STATS & DATA MANAGEMENT
    // ============================================
    updateStats() {
        const records = this.attendanceRecords.filter(r => 
            new Date(r.date).getMonth() === new Date().getMonth()
        );
        
        this.stats = {
            total: records.length,
            hadir: records.filter(r => r.status === 'hadir').length,
            alpha: records.filter(r => r.status === 'alpha').length,
            sakit: records.filter(r => r.status === 'sakit').length,
            izin: records.filter(r => r.status === 'izin').length
        };

        this.updateStatsUI();
    }

    updateStatsUI() {
        document.querySelectorAll('.stat-number').forEach((el, index) => {
            const keys = ['hadir', 'alpha', 'sakit', 'izin'];
            const key = keys[index];
            el.textContent = this.stats[key];
            
            // Update percentage for hadir
            if (key === 'hadir' && this.stats.total > 0) {
                const percentEl = el.parentElement.querySelector('.stat-label');
                const percentage = Math.round((this.stats.hadir / this.stats.total) * 100);
                percentEl.textContent = `Hadir (${percentage}%)`;
            }
        });
    }

    // ============================================
    // UI RENDERING
    // ============================================
    renderAttendanceTable() {
        const tbody = document.getElementById('attendanceTable');
        if (!tbody) return;

        tbody.innerHTML = this.attendanceRecords.slice(0, 10).map(record => `
            <tr>
                <td>${record.date}</td>
                <td>${record.course}</td>
                <td>${record.lecturer}</td>
                <td><span class="status ${record.status}">${this.formatStatus(record.status)}</span></td>
                <td>${record.time || '-'}</td>
                <td><button class="table-btn" data-id="${record.id}">Detail</button></td>
            </tr>
        `).join('');
    }

    formatStatus(status) {
        const statusMap = {
            'hadir': 'Hadir',
            'alpha': 'Alpha',
            'sakit': 'Sakit',
            'izin': 'Izin'
        };
        return statusMap[status] || status;
    }

    // ============================================
    // MODAL SYSTEM
    // ============================================
    showSuccessModal(attendance) {
        const modal = document.getElementById('successModal');
        const title = document.getElementById('modalTitle');
        const message = document.getElementById('modalMessage');

        title.textContent = `Absen ${this.formatStatus(attendance.status)}!`;
        message.innerHTML = `
            Anda berhasil absen <strong>${this.formatStatus(attendance.status)}</strong><br>
            <small>Mata Kuliah: ${attendance.course} - ${attendance.time}</small>
        `;

        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
    }

    closeModal() {
        const modal = document.getElementById('successModal');
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }

    showAttendanceDetail(id) {
        const record = this.attendanceRecords.find(r => r.id == id);
        if (!record) return;

        alert(`
            📋 DETAIL KEHADIRAN
            NIM: ${record.nim}
            Nama: ${record.name}
            Tanggal: ${record.date}
            Mata Kuliah: ${record.course}
            Dosen: ${record.lecturer}
            Status: ${this.formatStatus(record.status)}
            Waktu: ${record.time}
        `);
    }

    // ============================================
    // SEARCH FUNCTIONALITY
    // ============================================
    searchTable(query) {
        const rows = document.querySelectorAll('#attendanceTable tr');
        const q = query.toLowerCase().trim();

        rows.forEach(row => {
            const text = row.textContent.toLowerCase();
            row.style.display = text.includes(q) ? '' : 'none';
        });
    }

    // ============================================
    // REAL-TIME FEATURES
    // ============================================
    startRealTimeUpdates() {
        // Simulate real-time notifications
        setInterval(() => {
            if (Math.random() > 0.7) {
                this.showNotification('Mata kuliah baru dimulai!', 'info');
            }
        }, 30000);

        // Auto refresh stats every minute
        setInterval(() => {
            this.updateStats();
        }, 60000);
    }

    showNotification(message, type = 'info') {
        // Create notification
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#48bb78' : '#4299e1'};
            color: white;
            padding: 20px 30px;
            border-radius: 15px;
            box-shadow: 0 15px 35px rgba(0,0,0,0.2);
            z-index: 2000;
            transform: translateX(400px);
            transition: transform 0.4s ease;
            font-weight: 600;
        `;
        notification.textContent = message;
        document.body.appendChild(notification);

        // Animate in
        requestAnimationFrame(() => {
            notification.style.transform = 'translateX(0)';
        });

        // Auto remove
        setTimeout(() => {
            notification.style.transform = 'translateX(400px)';
            setTimeout(() => notification.remove(), 400);
        }, 4000);
    }

    // ============================================
    // DATA PERSISTENCE
    // ============================================
    loadData() {
        const saved = localStorage.getItem('attendanceRecords');
        if (saved) {
            this.attendanceRecords = JSON.parse(saved);
        } else {
            // Seed data
            this.seedDemoData();
        }
    }

    seedDemoData() {
        const demoData = [
            { id: 1, nim: '202310101', name: 'Rizky Maulana', date: '2024-01-15', time: '08:30', course: 'Algoritma & Pemrograman', lecturer: 'Dr. Budi Santoso', status: 'hadir' },
            { id: 2, nim: '202310101', name: 'Rizky Maulana', date: '2024-01-14', time: '09:15', course: 'Struktur Data', lecturer: 'Prof. Sari Wulandari', status: 'izin' },
            { id: 3, nim: '202310101', name: 'Rizky Maulana', date: '2024-01-13', time: '10:45', course: 'Matematika Diskrit', lecturer: 'Dr. Ahmad Fauzi', status: 'hadir' },
            { id: 4, nim: '202310101', name: 'Rizky Maulana', date: '2024-01-12', time: null, course: 'Basis Data', lecturer: 'Nina Kartika, S.T.', status: 'alpha' }
        ];
        this.attendanceRecords = demoData;
        localStorage.setItem('attendanceRecords', JSON.stringify(demoData));
    }

    // ============================================
    // UTILITY FUNCTIONS
    // ============================================
    showLoading(element) {
        const originalText = element.innerHTML;
        element.innerHTML = '⏳ Memproses...';
        element.disabled = true;
        element.style.opacity = '0.7';
        element.dataset.original = originalText;
    }

    hideLoading(element) {
        const originalText = element.dataset.original;
        element.innerHTML = originalText;
        element.disabled = false;
        element.style.opacity = '1';
        delete element.dataset.original;
    }

    async getTodayCourse() {
        const courses = [
            { name: 'Pemrograman Web Lanjutan', lecturer: 'Dr. Budi Santoso, M.T.' },
            { name: 'Sistem Informasi', lecturer: 'Prof. Sari Wulandari, Ph.D.' },
            { name: 'Keamanan Siber', lecturer: 'Dr. Ahmad Fauzi, S.T., M.T.' }
        ];
        await this.simulateApiCall(500);
        return courses[Math.floor(Math.random() * courses.length)];
    }

    showWelcomeMessage() {
        setTimeout(() => {
            this.showNotification(`Selamat datang, ${this.currentUser.name}! 📚`, 'success');
        }, 1000);
    }
}

// ============================================
// SERVICE WORKER & PWA SUPPORT (Optional)
// ============================================
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(reg => console.log('SW registered'))
            .catch(err => console.log('SW failed'));
    });
}

// ============================================
// INIT SYSTEM
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    window.attendanceSystem = new AttendanceSystem();
});

// Export untuk debugging
window.AttendanceSystem = AttendanceSystem;

// Polyfill untuk older browsers
if (!Array.prototype.includes) {
    Array.prototype.includes = function(searchElement) {
        return this.indexOf(searchElement) !== -1;
    };
}