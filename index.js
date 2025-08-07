import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';

// Inisialisasi Firebase (jika data persistence diperlukan di masa depan)
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {};
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : '';

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// --- Komponen-komponen Umum ---
const Icon = ({ path, className = "w-6 h-6" }) => (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d={path} />
    </svg>
);

const Toast = ({ message, type, onDismiss }) => {
    if (!message) return null;
    const baseStyle = "fixed top-5 right-5 p-4 rounded-xl shadow-2xl text-white transform transition-all duration-300 z-50 animate-fade-in-down";
    const typeStyles = {
        success: "bg-green-500",
        error: "bg-red-500",
        info: "bg-blue-500",
    };
    useEffect(() => {
        const timer = setTimeout(onDismiss, 4000);
        return () => clearTimeout(timer);
    }, [onDismiss]);
    return (
        <div className={`${baseStyle} ${typeStyles[type] || typeStyles.info}`}>
            {message}
        </div>
    );
};

const Modal = ({ show, onClose, title, children, footer }) => {
    if (!show) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70 p-4 animate-fade-in" onClick={onClose}>
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col transform transition-transform duration-300 scale-100 animate-zoom-in" onClick={e => e.stopPropagation()}>
                <header className="flex justify-between items-center p-5 border-b border-gray-200 bg-blue-600 text-white rounded-t-3xl">
                    <h3 className="text-xl font-bold">{title}</h3>
                    <button onClick={onClose} className="text-white hover:text-blue-100 transition-colors">
                        <Icon path="M6 18L18 6M6 6l12 12" className="w-6 h-6" />
                    </button>
                </header>
                <main className="p-6 overflow-y-auto flex-1">
                    {children}
                </main>
                {footer && <footer className="p-5 border-t border-gray-200 flex justify-end gap-3 bg-gray-50 rounded-b-3xl">{footer}</footer>}
            </div>
        </div>
    );
};

const EditModal = ({ entry, onClose, onSave, activeTab, show }) => {
    if (!show || !entry) return null;
    const [formData, setFormData] = useState(entry);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => { setFormData(entry); }, [entry]);

    const handleChange = (e) => setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    
    const handleSave = async (e) => {
        e.preventDefault();
        setIsSaving(true);
        // Placeholder for save logic - replace with actual API call
        console.log("Saving data:", formData); 
        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 500)); 
        setIsSaving(false);
        onSave(formData); // Call the passed onSave prop
    };

    const renderFormFields = () => {
        const commonFields = (
            <>
                <div><label className="block text-sm font-semibold text-gray-700 mb-1">Nama Pemesan</label><input type="text" name="Nama Pemesan" value={formData['Nama Pemesan'] || ''} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-blue-500 focus:border-blue-500 transition-all duration-200" /></div>
                <div><label className="block text-sm font-semibold text-gray-700 mb-1">Nomor WhatsApp</label><input type="text" name="Nomor WhatsApp/Telepon" value={formData['Nomor WhatsApp/Telepon'] || ''} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-blue-500 focus:border-blue-500 transition-all duration-200" /></div>
            </>
        );
        switch (activeTab) {
            case 'pemesanan': return (<div className="space-y-4">{commonFields}<div><label className="block text-sm font-semibold text-gray-700 mb-1">Paket</label><input type="text" name="Paket" value={formData['Paket'] || ''} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-blue-500 focus:border-blue-500 transition-all duration-200" /></div><div><label className="block text-sm font-semibold text-gray-700 mb-1">Tanggal Acara</label><input type="date" name="Tanggal Acara" value={formData['Tanggal Acara'] ? new Date(formData['Tanggal Acara']).toISOString().split('T')[0] : ''} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-blue-500 focus:border-blue-500 transition-all duration-200" /></div></div>);
            default: return <div className="space-y-4">{commonFields}</div>;
        }
    };
    
    return (
        <Modal show={show} onClose={onClose} title={`Edit Data ${activeTab}`}>
            <form onSubmit={handleSave}>
                {renderFormFields()}
                <footer className="flex justify-end space-x-3 mt-6 pt-5 border-t border-gray-200">
                    <button type="button" onClick={onClose} className="px-6 py-2 bg-gray-200 text-gray-800 rounded-full hover:bg-gray-300 transition-all duration-200 shadow-sm">Batal</button>
                    <button type="submit" disabled={isSaving} className="px-6 py-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:bg-blue-400 transition-all duration-200 shadow-md">{isSaving ? 'Menyimpan...' : 'Simpan'}</button>
                </footer>
            </form>
        </Modal>
    );
};

// --- Fungsi Pembantu ---
const formatDate = (dateString) => { if (!dateString) return '-'; const date = new Date(dateString); if (isNaN(date.getTime())) return dateString; return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }).format(date); };
const formatTime = (dateString) => { if (!dateString) return '-'; const date = new Date(dateString); if (isNaN(date.getTime())) return dateString; return new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false }).format(date); };
const normalizeData = (data) => {
    if (!data || !Array.isArray(data)) return [];
    return data.map(entry => {
        const newEntry = {};
        for (const key in entry) {
            if (Object.prototype.hasOwnProperty.call(entry, key)) {
                const normalizedKey = key.replace('Nomor WhatsApp', 'Nomor WhatsApp/Telepon').replace('Link Maps', 'Link Google Maps').replace('Link Materi Publikasi', 'Link Google Drive').replace('Catatan Tambahan Publikasi', 'Catatan Tambahan');
                newEntry[normalizedKey] = entry[key];
            }
        }
        return newEntry;
    });
};

const DetailSection = ({ title, icon, children }) => (
    <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
        <h4 className="text-lg font-bold text-gray-800 mb-3 flex items-center">
            <Icon path={icon} className="w-5 h-5 mr-2 text-blue-500" />
            {title}
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-sm">
            {children}
        </div>
    </div>
);

const DetailItem = ({ label, value, type }) => {
    let displayValue = value || '-';
    let href = null;

    if (type === 'date') displayValue = formatDate(value);
    if (type === 'time') displayValue = formatTime(value);
    if (type === 'link') href = value;
    if (label === 'Nomor WhatsApp') href = `https://wa.me/62${String(value || '').replace(/[^0-9]/g, '').slice(1)}`;

    return (
        <p className="text-gray-600">
            <strong className="text-gray-900">{label}:</strong>{' '}
            {href ? <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline transition-colors">{displayValue}</a> : displayValue}
        </p>
    );
};

// Fungsi untuk membuat konten HTML dari detail entri
const generateDetailHtml = (entry) => {
    if (!entry) return '';

    const fieldMap = {
        'Nama Pemesan': { label: 'Nama Pemesan', section: 'client' },
        'Nomor WhatsApp/Telepon': { label: 'Nomor WhatsApp', section: 'client' },
        'Paket': { label: 'Paket', section: 'event' },
        'Tanggal Acara': { label: 'Tanggal Acara', section: 'event', type: 'date' },
        'Waktu Acara': { label: 'Waktu Acara', section: 'event', type: 'time' },
        'Link Google Maps': { label: 'Lokasi Acara', section: 'event', type: 'link' },
        'Nama Mempelai Wanita': { label: 'Nama Mempelai Wanita', section: 'event' },
        'Nama Mempelai Pria': { label: 'Nama Mempelai Pria', section: 'event' },
        'Catatan Tambahan': { label: 'Catatan Tambahan', section: 'notes' },
        'Link Google Drive': { label: 'Link Materi', section: 'files', type: 'link' },
        'Nama File Publikasi': { label: 'Nama File', section: 'files' },
    };

    const sections = { client: [], event: [], files: [], notes: [], others: [], };
    
    const sortedKeys = Object.keys(entry).sort((a, b) => {
        const order = ['Nama Pemesan', 'Nomor WhatsApp/Telepon', 'Paket', 'Tanggal Acara', 'Timestamp'];
        return order.indexOf(a) - order.indexOf(b);
    });

    sortedKeys.forEach(key => {
        if (key === 'Timestamp' || key === 'type') return;
        const mappedField = fieldMap[key];
        const section = mappedField ? mappedField.section : 'others';
        if (section === 'notes') {
             if (entry[key]) {
                sections.notes.push({ key, label: mappedField.label, value: entry[key] });
             }
        } else {
            sections[section].push({ key, label: mappedField ? mappedField.label : key, value: entry[key], type: mappedField ? mappedField.type : null });
        }
    });

    const getHtmlForSection = (title, icon, items) => {
        if (items.length === 0) return '';
        const itemsHtml = items.map(item => {
            let displayValue = item.value || '-';
            let href = null;
            if (item.type === 'date') displayValue = formatDate(item.value);
            if (item.type === 'time') displayValue = formatTime(item.value);
            if (item.type === 'link') href = item.value;
            if (item.label === 'Nomor WhatsApp') href = `https://wa.me/62${String(item.value || '').replace(/[^0-9]/g, '').slice(1)}`;

            const valueHtml = href ? `<a href="${href}" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:underline">${displayValue}</a>` : displayValue;
            
            return `<p class="text-gray-600"><strong class="text-gray-900">${item.label}:</strong> ${valueHtml}</p>`;
        }).join('');

        return `
            <div class="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
                <h4 class="text-lg font-bold text-gray-800 mb-3 flex items-center">
                    ${title}
                </h4>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-sm">
                    ${itemsHtml}
                </div>
            </div>
        `;
    };
    
    const notesHtml = sections.notes.length > 0 ? `<div class="bg-white p-5 rounded-xl shadow-sm border border-gray-100"><h4 class="text-lg font-bold text-gray-800 mb-3 flex items-center">Catatan Tambahan</h4><p>${sections.notes[0].value}</p></div>` : '';

    return `
        <h1 class="text-2xl font-bold mb-4">Detail Data ${entry.type}</h1>
        <div class="space-y-4">
            ${getHtmlForSection('Informasi Klien', 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z', sections.client)}
            ${getHtmlForSection('Detail Acara', 'M8 7V3m8 4V3m-9 8h.01M7 11h.01M7 15h.01M17 11h.01M17 15h.01M12 15h.01M12 11h.01M9 16h6a2 2 0 002-2V6a2 2 0 00-2-2H9a2 2 0 00-2 2v10a2 2 0 002 2z', sections.event)}
            ${getHtmlForSection('Informasi File', 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z', sections.files)}
            ${notesHtml}
            ${getHtmlForSection('Data Lainnya', 'M4 6h16M4 10h16M4 14h16M4 18h16', sections.others)}
        </div>
    `;
};

// --- Komponen Konten Detail ---
const DetailContent = ({ entry }) => {
    if (!entry) return null;

    const fieldMap = {
        'Nama Pemesan': { label: 'Nama Pemesan', section: 'client' },
        'Nomor WhatsApp/Telepon': { label: 'Nomor WhatsApp', section: 'client' },
        'Paket': { label: 'Paket', section: 'event' },
        'Tanggal Acara': { label: 'Tanggal Acara', section: 'event', type: 'date' },
        'Waktu Acara': { label: 'Waktu Acara', section: 'event', type: 'time' },
        'Link Google Maps': { label: 'Lokasi Acara', section: 'event', type: 'link' },
        'Nama Mempelai Wanita': { label: 'Nama Mempelai Wanita', section: 'event' },
        'Nama Mempelai Pria': { label: 'Nama Mempelai Pria', section: 'event' },
        'Catatan Tambahan': { label: 'Catatan Tambahan', section: 'notes' },
        'Link Google Drive': { label: 'Link Materi', section: 'files', type: 'link' },
        'Nama File Publikasi': { label: 'Nama File', section: 'files' },
    };

    const sections = { client: [], event: [], files: [], notes: [], others: [], };
    
    const sortedKeys = Object.keys(entry).sort((a, b) => {
        const order = ['Nama Pemesan', 'Nomor WhatsApp/Telepon', 'Paket', 'Tanggal Acara', 'Timestamp'];
        return order.indexOf(a) - order.indexOf(b);
    });

    sortedKeys.forEach(key => {
        if (key === 'Timestamp' || key === 'type') return;
        const mappedField = fieldMap[key];
        const section = mappedField ? mappedField.section : 'others';
        if (section === 'notes') {
             if (entry[key]) {
                sections.notes.push({ key, label: mappedField.label, value: entry[key] });
             }
        } else {
            sections[section].push({ key, label: mappedField ? mappedField.label : key, value: entry[key], type: mappedField ? mappedField.type : null });
        }
    });

    return (
        <div className="space-y-4">
            {sections.client.length > 0 && (
                <DetailSection title="Informasi Klien" icon="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z">
                    {sections.client.map(item => <DetailItem key={item.key} label={item.label} value={item.value} />)}
                </DetailSection>
            )}
            {sections.event.length > 0 && (
                <DetailSection title="Detail Acara" icon="M8 7V3m8 4V3m-9 8h.01M7 11h.01M7 15h.01M17 11h.01M17 15h.01M12 15h.01M12 11h.01M9 16h6a2 2 0 002-2V6a2 2 0 00-2-2H9a2 2 0 00-2 2v10a2 2 0 002 2z">
                    {sections.event.map(item => <DetailItem key={item.key} label={item.label} value={item.value} type={item.type} />)}
                </DetailSection>
            )}
            {sections.files.length > 0 && (
                <DetailSection title="Informasi File" icon="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z">
                    {sections.files.map(item => <DetailItem key={item.key} label={item.label} value={item.value} type={item.type} />)}
                </DetailSection>
            )}
            {sections.notes.length > 0 && (
                <DetailSection title="Catatan Tambahan" icon="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z">
                    <p>{sections.notes[0].value}</p>
                </DetailSection>
            )}
            {sections.others.length > 0 && (
                <DetailSection title="Data Lainnya" icon="M4 6h16M4 10h16M4 14h16M4 18h16">
                    {sections.others.map(item => <DetailItem key={item.key} label={item.label} value={item.value} />)}
                </DetailSection>
            )}
        </div>
    );
};

// --- Tampilan Dashboard ---
const DashboardView = ({ scriptUrl }) => {
    const [allData, setAllData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedMonth, setSelectedMonth] = useState(null);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedEntry, setSelectedEntry] = useState(null);
    const [agreementModal, setAgreementModal] = useState({ show: false, title: '', content: '' });

    // State baru untuk kalender
    const [currentDate, setCurrentDate] = useState(new Date()); // Tanggal yang sedang ditampilkan di kalender
    const [selectedCalendarDate, setSelectedCalendarDate] = useState(null); // Tanggal yang diklik di kalender

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [pemesananRes, revisiRes, publikasiRes] = await Promise.all([
                fetch(`${scriptUrl}?formType=pemesanan`),
                fetch(`${scriptUrl}?formType=revisi`),
                fetch(`${scriptUrl}?formType=publikasi`)
            ]);
            const pemesananData = normalizeData(await pemesananRes.json());
            const revisiData = normalizeData(await revisiRes.json());
            const publikasiData = normalizeData(await publikasiRes.json());
            setAllData([
                ...pemesananData.map(d => ({ ...d, type: 'Pemesanan' })),
                ...revisiData.map(d => ({ ...d, type: 'Revisi' })),
                ...publikasiData.map(d => ({ ...d, type: 'Publikasi' })),
            ]);
        } catch (err) { setError("Gagal memuat data."); } 
        finally { setLoading(false); }
    }, [scriptUrl]);

    useEffect(() => { fetchData(); }, [fetchData]);

    const groupedData = useMemo(() => {
        return allData.reduce((acc, entry) => {
            const eventDate = entry['Tanggal Acara'];
            if (eventDate) {
                const date = new Date(eventDate);
                if (!isNaN(date.getTime())) {
                    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
                    const dayKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

                    if (!acc[monthKey]) acc[monthKey] = { totalEntries: 0, entries: [] };
                    acc[monthKey].totalEntries++;
                    acc[monthKey].entries.push(entry);

                    if (!acc[dayKey]) acc[dayKey] = [];
                    acc[dayKey].push(entry);
                }
            }
            return acc;
        }, {});
    }, [allData]);
    
    const handleRowClick = (entry) => { setSelectedEntry(entry); setShowDetailModal(true); };

    const handlePrintDetail = () => {
        if (!selectedEntry) return;
        const printWindow = window.open('', '_blank');
        const detailHtml = generateDetailHtml(selectedEntry);
        printWindow.document.write(`
            <!DOCTYPE html>
            <html lang="id">
            <head>
                <title>Detail Data ${selectedEntry.type}</title>
                <script src="https://cdn.tailwindcss.com"></script>
                <style>
                    body { font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"; padding: 2rem; color: #1a202c; }
                    .prose { max-width: none; }
                    @media print { body { background: none; } }
                </style>
            </head>
            <body class="prose max-w-none">
                ${detailHtml}
            </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
    };

    const handlePrintContract = () => {
        const printWindow = window.open('', '_blank');
        const contractContent = agreementModal.content;
        printWindow.document.write(`
            <!DOCTYPE html>
            <html lang="id">
            <head>
                <title>Kontrak Layanan</title>
                <script src="https://cdn.tailwindcss.com"></script>
                <style>
                    body { font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"; padding: 2rem; color: #1a202c; }
                    .prose { max-width: none; }
                    @media print { body { background: none; } }
                </style>
            </head>
            <body class="prose max-w-none">
                ${contractContent}
            </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
    };
    
    const openAgreementModal = useCallback((type) => {
        let title = '';
        let content = '';
        const clientName = selectedEntry?.['Nama Pemesan'] || 'Klien (Pemesan Jasa)';
        let agreementDate = selectedEntry?.['Tanggal Acara'] ? formatDate(selectedEntry['Tanggal Acara']) : '[Tanggal Belum Ditentukan]';

        switch (type) {
            case 'client-agreement':
                title = 'Persetujuan Klien';
                content = `
                    <h1 class="text-2xl font-bold mb-4">Persetujuan Klien</h1>
                    <p>Dengan ini, klien menyetujui bahwa:</p>
                    <ul class="list-disc list-inside mt-2 space-y-1">
                        <li>Semua informasi yang diberikan dalam formulir ini adalah benar dan akurat.</li>
                        <li>Klien telah memahami dan menyetujui ruang lingkup layanan yang dipilih.</li>
                        <li>Klien bertanggung jawab penuh atas keaslian dan keabsahan dokumen atau informasi yang dilampirkan.</li>
                        <li>Klien akan kooperatif dalam memberikan informasi tambahan yang diperlukan oleh FILANTROPI GRAFI.</li>
                        <li>FILANTROPI GRAFI berhak menolak atau membatalkan layanan jika ditemukan ketidaksesuaian atau pelanggaran terhadap persetujuan ini.</li>
                    </ul>
                `;
                break;
            case 'terms':
                title = 'Syarat & Ketentuan';
                content = `
                    <h1 class="text-2xl font-bold mb-4">Syarat & Ketentuan</h1>
                    <p>Harap baca syarat dan ketentuan berikut dengan seksama sebelum menggunakan layanan kami:</p>
                    <ul class="list-disc list-inside mt-2 space-y-1">
                        <li><strong>Pembayaran:</strong> Pembayaran downpayment wajib dilakukan sesuai dengan kesepakatan awal untuk mengkonfirmasi pemesanan. Sisa pembayaran akan diatur kemudian.</li>
                        <li><strong>Pembatalan:</strong> Pembatalan layanan setelah pembayaran downpayment dapat dikenakan biaya pembatalan sesuai kebijakan FILANTROPI GRAFI.</li>
                        <li><strong>Perubahan Jadwal:</strong> Perubahan jadwal harus dikomunikasikan setidaknya H-7 acara. Perubahan mendadak dapat dikenakan biaya tambahan.</li>
                        <li><strong>Hak Cipta:</strong> Hak cipta atas hasil karya tetap menjadi milik FILANTROPI GRAFI. Penggunaan komersial tanpa izin tertulis tidak diperkenankan.</li>
                        <li><strong>Privasi:</strong> FILANTROPI GRAFI berkomitmen menjaga kerahasiaan data pribadi klien.</li>
                        <li><strong>Revisi:</strong> Jumlah revisi yang diperbolehkan akan diatur dalam perjanjian kontrak. Revisi di luar ketentuan dapat dikenakan biaya tambahan.</li>
                        <li><strong>Publikasi:</strong> FILANTROPI GRAFI berhak menggunakan hasil karya untuk keperluan portofolio dan promosi, kecuali ada perjanjian khusus yang melarangnya.</li>
                    </ul>
                    <p class="mt-4">Dengan melanjutkan, Anda dianggap telah membaca, memahami, dan menyetujui semua syarat dan ketentuan ini.</p>
                `;
                break;
            case 'contract':
                title = 'PERJANJIAN KONTRAK LAYANAN FOTO & VIDEO';
                content = `
                    <h1 class="text-3xl font-bold text-center mb-8">PERJANJIAN KONTRAK LAYANAN FOTO & VIDEO</h1>
                    <p><strong>FILANTROPI GRAFI</strong> (Penyedia Jasa) dan <strong>${clientName}</strong> (pemesan)</p>
                    <p>Tanggal Persetujuan: ${agreementDate}</p>
                    <br><h4><strong>Pasal 1: Lingkup Pekerjaan</strong></h4>
                    <p>Penyedia Jasa akan menyediakan layanan fotografi dan/atau videografi sesuai paket yang dipilih oleh Klien. Rincian layanan termasuk:<ul><li>Durasi dokumentasi</li><li>Jumlah kru fotografer/videografer</li><li>Jenis output (foto digital, album cetak, video highlight, dll.)</li><li>Estimasi waktu pengerjaan dan penyerahan hasil</li></ul>Lampiran teknis dan rundown akan menjadi bagian yang tidak terpisahkan dari kontrak ini.</p>
                    <br><h4><strong>Pasal 2: Jadwal dan Lokasi</strong></h4>
                    <p>Klien wajib memberikan informasi detail tentang jadwal dan lokasi acara minimal 7 hari sebelum hari H. Perubahan jadwal atau lokasi hanya akan diterima jika disampaikan secara tertulis dan disetujui bersama. Keterlambatan dalam pemberian informasi dapat berdampak pada penurunan kualitas layanan dan bukan menjadi tanggung jawab Penyedia Jasa.</p>
                    <br><h4><strong>Pasal 3: Pembayaran</strong></h4>
                    <p>Biaya total layanan akan dituangkan dalam invoice terpisah. Ketentuan pembayaran:<ul><li>Down Payment (DP) sebesar 30% dari total biaya dibayarkan saat tanda tangan kontrak.</li><li>Pelunasan wajib dilakukan maksimal H+5 dari tanggal acara atau sebelum hasil akhir diserahkan.</li><li>Down Payment tidak dapat dikembalikan apabila pembatalan dilakukan oleh Klien.</li></ul>Jika Klien tidak melakukan pelunasan dalam waktu 14 hari setelah acara dan tidak dapat dihubungi, Penyedia Jasa berhak:<ul><li>Menunda penyerahan hasil</li><li>Menghapus arsip file setelah 60 hari</li><li>Menerapkan denda keterlambatan sesuai ketentuan</li></ul></p>
                    <br><h4><strong>Pasal 4: Hasil Karya</strong></h4>
                    <p>Hasil karya akan diserahkan dalam bentuk digital (Google Drive/USB/Online Gallery) dan/atau fisik sesuai paket. Estimasi waktu pengerjaan adalah 30-60 hari kerja sejak acara berlangsung. Penyedia Jasa akan menyimpan file cadangan selama maksimal 60 hari setelah penyerahan. Apabila file rusak atau hilang setelah penyerahan karena kesalahan Klien (hapus sendiri, kehilangan file, dll.), maka:<ul><li>Penyedia Jasa tidak berkewajiban untuk menyediakan kembali file</li><li>Biaya pemulihan akan dibebankan pada Klien jika file masih tersedia di arsip</li></ul>If file hilang/rusak karena kesalahan teknis dari Penyedia Jasa, maka Klien berhak atas:<ul><li>Kompensasi maksimal 100% dari nilai pembayaran</li><li>Dan/atau mengganti kerugian dengan kesepakatan bersama</li></ul></p>
                    <br><h4><strong>Pasal 5: Revisi</strong></h4>
                    <p>Klien berhak atas 3 kali revisi minor dalam waktu maksimal 7 hari setelah hasil diserahkan. Revisi minor mencakup: penggantian lagu, urutan klip, filter warna minor, dan cropping. Revisi mayor seperti penambahan footage, penggantian narasi, atau editing ulang akan dikenakan biaya tambahan. Permintaan revisi di luar waktu yang ditentukan dianggap tidak berlaku.</p>
                    <br><h4><strong>Pasal 6: Force Majeure</strong></h4>
                    <p>Kedua belah pihak dibebaskan dari tanggung jawab jika terjadi kejadian luar biasa di luar kendali (bencana alam, kerusuhan, kecelakaan, sakit mendadak, dll.). Dalam hal ini, jadwal dan kewajiban dapat dinegosiasikan ulang secara adil.</p>
                    <br><h4><strong>Pasal 7: Tanggung Jawab Klien</strong></h4>
                    <p>Klien wajib menyediakan akomodasi dan konsumsi bagi kru apabila lokasi jauh dari domisili atau berlangsung lebih dari 5 jam. Klien wajib memberikan akses tanpa hambatan selama dokumentasi berlangsung. Jika Klien atau pihak ketiga mengganggu proses dokumentasi (membatasi akses, mengatur secara berlebihan, atau intervensi teknis), maka hasil dokumentasi menjadi tanggung jawab bersama.</p>
                    <br><h4><strong>Pasal 8: Ketidakhadiran dan Komunikasi</strong></h4>
                    <p>Apabila Klien tidak memberikan kabar atau tidak hadir tanpa alasan yang sah:<ul><li>Jadwal layanan akan dibatalkan sepihak setelah 2 kali upaya konfirmasi gagal</li><li>DP dianggap hangus</li></ul>Jika komunikasi dari Klien berhenti sebelum pelunasan:<ul><li>Penyedia Jasa berhak menghentikan proses pengolahan hasil</li><li>Hak akses terhadap hasil dokumentasi akan ditangguhkan</li></ul></p>
                    <br><h4><strong>Pasal 9: Hak Cipta dan Penggunaan</strong></h4>
                    <p>Hak cipta hasil karya dimiliki oleh Penyedia Jasa. Klien memiliki hak penuh untuk menggunakan hasil dokumentasi untuk keperluan pribadi. Penyedia Jasa berhak menggunakan hasil karya untuk portofolio, promosi, dan publikasi, kecuali disepakati lain secara tertulis.</p>
                    <br><h4><strong>Pasal 10: Penyelesaian Sengketa</strong></h4>
                    <p>Semua sengketa akan diupayakan melalui musyawarah mufakat. Jika tidak tercapai, maka akan diselesaikan melalui jalur hukum sesuai hukum Republik Indonesia.</p>
                    <br><h4><strong>Penutup</strong></h4>
                    <p>Perjanjian ini berlaku sejak ditandatangani oleh kedua belah pihak dan akan berakhir setelah seluruh kewajiban dipenuhi. Dengan menandatangani, kedua pihak menyatakan telah membaca, memahami, dan menyetujui seluruh isi kontrak.</p>
                `;
                break;
            default:
                title = 'Dokumen Tidak Dikenal';
                content = '<p>Konten dokumen ini tidak tersedia.</p>';
        }
        setAgreementModal({ show: true, title, content });
        setShowDetailModal(false); 
    }, [selectedEntry]);

    // Fungsi untuk mengubah bulan di kalender
    const handleMonthChange = (offset) => {
        setCurrentDate(prevDate => {
            const newDate = new Date(prevDate.getFullYear(), prevDate.getMonth() + offset, 1);
            return newDate;
        });
        setSelectedCalendarDate(null); // Reset selected date when month changes
    };

    // Fungsi untuk mendapatkan hari-hari dalam sebulan untuk kalender
    const getDaysInMonth = (year, month) => {
        const firstDayOfMonth = new Date(year, month, 1);
        const lastDayOfMonth = new Date(year, month + 1, 0);
        const numDays = lastDayOfMonth.getDate();
        const startDayOfWeek = firstDayOfMonth.getDay(); // 0 for Sunday, 1 for Monday

        const days = [];
        // Tambahkan hari-hari kosong di awal bulan
        for (let i = 0; i < startDayOfWeek; i++) {
            days.push(null);
        }
        // Tambahkan hari-hari dalam bulan
        for (let i = 1; i <= numDays; i++) {
            days.push(new Date(year, month, i));
        }
        return days;
    };

    const daysInCurrentMonth = useMemo(() => {
        return getDaysInMonth(currentDate.getFullYear(), currentDate.getMonth());
    }, [currentDate]);

    // Data untuk rangkuman harian
    const dailySummaryData = useMemo(() => {
        if (!selectedCalendarDate) return [];
        const selectedDayKey = `${selectedCalendarDate.getFullYear()}-${String(selectedCalendarDate.getMonth() + 1).padStart(2, '0')}-${String(selectedCalendarDate.getDate()).padStart(2, '0')}`;
        return groupedData[selectedDayKey] || [];
    }, [selectedCalendarDate, groupedData]);

    return (
        <div className="p-4 sm:p-6 lg:p-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
            <p className="text-gray-600 mb-8">Ringkasan aktivitas pesanan Anda.</p>
            {loading ? (
                <div className="text-center p-8"><span className="text-lg text-gray-500">Memuat data...</span></div>
            ) : error ? (
                <div className="text-center p-8 text-red-500">{error}</div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Bagian Kalender */}
                    <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-100">
                        <div className="flex justify-between items-center mb-4">
                            <button onClick={() => handleMonthChange(-1)} className="p-2 rounded-full hover:bg-gray-100 transition-colors">
                                <Icon path="M15 19l-7-7 7-7" className="w-5 h-5 text-gray-600" />
                            </button>
                            <h2 className="text-xl font-bold text-gray-800">
                                {currentDate.toLocaleString('id-ID', { month: 'long', year: 'numeric' })}
                            </h2>
                            <button onClick={() => handleMonthChange(1)} className="p-2 rounded-full hover:bg-gray-100 transition-colors">
                                <Icon path="M9 5l7 7-7 7" className="w-5 h-5 text-gray-600" />
                            </button>
                        </div>
                        <div className="grid grid-cols-7 text-center text-sm font-semibold text-gray-500 mb-2">
                            {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map(day => (
                                <div key={day} className="p-2">{day}</div>
                            ))}
                        </div>
                        <div className="grid grid-cols-7 gap-1">
                            {daysInCurrentMonth.map((day, index) => {
                                const isToday = day && day.toDateString() === new Date().toDateString();
                                const hasData = day && groupedData[`${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`]?.length > 0;
                                const isSelected = selectedCalendarDate && day && day.toDateString() === selectedCalendarDate.toDateString();

                                return (
                                    <div
                                        key={index}
                                        className={`p-2 rounded-lg flex items-center justify-center text-sm cursor-pointer transition-all duration-200
                                            ${day ? 'text-gray-800 hover:bg-blue-100' : 'text-gray-400 cursor-default'}
                                            ${isToday ? 'bg-blue-500 text-white font-bold' : ''}
                                            ${hasData && !isToday ? 'bg-green-100 text-green-800 font-medium' : ''}
                                            ${isSelected && !isToday ? 'bg-blue-200 text-blue-800 ring-2 ring-blue-500' : ''}
                                        `}
                                        onClick={() => day && setSelectedCalendarDate(day)}
                                    >
                                        {day ? day.getDate() : ''}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Bagian Rangkuman Data Harian */}
                    <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-100">
                        <h2 className="text-xl font-bold text-gray-800 mb-4">
                            Rangkuman Data {selectedCalendarDate ? formatDate(selectedCalendarDate.toISOString()) : 'Harian'}
                        </h2>
                        {selectedCalendarDate ? (
                            dailySummaryData.length > 0 ? (
                                <ul className="divide-y divide-gray-200">
                                    {dailySummaryData.map((entry, index) => (
                                        <li key={index} onClick={() => handleRowClick(entry)} className="p-3 hover:bg-blue-50 cursor-pointer rounded-lg transition-colors">
                                            <p className="font-semibold text-blue-700">{entry['Nama Pemesan']}</p>
                                            <p className="text-sm text-gray-600">{entry['Paket']}</p>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-gray-500">Tidak ada pesanan untuk tanggal ini.</p>
                            )
                        ) : (
                            <p className="text-gray-500">Pilih tanggal di kalender untuk melihat rangkuman.</p>
                        )}
                    </div>

                    {/* Bagian Ringkasan Bulanan (yang sudah ada) */}
                    <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-6">
                        {Object.keys(groupedData)
                            .filter(key => key.includes('-') && key.length === 7) // Filter hanya kunci bulan (YYYY-MM)
                            .sort()
                            .map(month => (
                            <div key={month} onClick={() => setSelectedMonth(month)} className={`cursor-pointer bg-white p-6 rounded-2xl shadow-md transition-all duration-300 hover:shadow-lg hover:scale-[1.02] flex items-center justify-between ${selectedMonth === month ? 'ring-4 ring-blue-500 ring-offset-2' : ''}`}>
                                <div>
                                    <h3 className="text-xl font-bold text-blue-600">{new Date(month).toLocaleString('id-ID', { month: 'long', year: 'numeric' })}</h3>
                                    <p className="text-gray-500">Total Pesanan: {groupedData[month].totalEntries}</p>
                                </div>
                                <Icon path="M9 5l7 7-7 7" className="w-6 h-6 text-gray-400" />
                            </div>
                        ))}
                    </div>
                    {selectedMonth && (
                        <div className="lg:col-span-2 bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100">
                            <h3 className="text-xl font-bold p-4 border-b text-gray-800 bg-gray-50">Detail Pesanan {new Date(selectedMonth).toLocaleString('id-ID', { month: 'long', year: 'numeric' })}</h3>
                            <ul className="divide-y divide-gray-200">
                                {groupedData[selectedMonth].entries.map(entry => (
                                    <li key={entry.Timestamp} onClick={() => handleRowClick(entry)} className="p-4 flex items-center justify-between hover:bg-blue-50 cursor-pointer transition-colors duration-200">
                                        <div>
                                            <p className="font-semibold text-blue-700">{entry['Nama Pemesan']}</p>
                                            <p className="text-sm text-gray-600">{entry['Paket']} - {formatDate(entry['Tanggal Acara'])}</p>
                                        </div>
                                        <div className={`text-xs font-bold px-3 py-1 rounded-full ${entry.type === 'Pemesanan' ? 'bg-green-100 text-green-800' : entry.type === 'Revisi' ? 'bg-yellow-100 text-yellow-800' : 'bg-purple-100 text-purple-800'}`}>
                                            {entry.type}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            )}
            
            <Modal show={showDetailModal} onClose={() => setShowDetailModal(false)} title={`Detail ${selectedEntry?.type}`} footer={
                <>
                    <button onClick={() => openAgreementModal('client-agreement')} className="px-5 py-2 text-sm bg-gray-600 text-white rounded-full hover:bg-gray-700 transition-colors shadow-md">Persetujuan Klien</button>
                    <button onClick={() => openAgreementModal('terms')} className="px-5 py-2 text-sm bg-yellow-500 text-white rounded-full hover:bg-yellow-600 transition-colors shadow-md">Syarat & Ketentuan</button>
                    {selectedEntry?.type === 'Pemesanan' && <button onClick={() => openAgreementModal('contract')} className="px-5 py-2 text-sm bg-green-600 text-white rounded-full hover:bg-green-700 transition-colors shadow-md">Kontrak Lengkap</button>}
                    <button onClick={handlePrintDetail} className="px-5 py-2 text-sm bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-colors shadow-md">
                        <Icon path="M17 17H7V6a1 1 0 011-1h6a1 1 0 011 1v11zM7 11v6m10-6v6m0 0a1 1 0 001-1V6a1 1 0 00-1-1h-6a1 1 0 00-1 1v11a1 1 0 001 1h6z" className="w-4 h-4 mr-2 inline" />
                        Cetak Detail
                    </button>
                </>
            }>
                <DetailContent entry={selectedEntry} />
            </Modal>
            <Modal show={agreementModal.show} onClose={() => setAgreementModal({ show: false, title: '', content: '' })} title={agreementModal.title}>
                <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: agreementModal.content }} />
                {agreementModal.title === 'PERJANJIAN KONTRAK LAYANAN FOTO & VIDEO' && (
                    <footer className="flex justify-end mt-6 pt-5 border-t border-gray-200">
                        <button onClick={handlePrintContract} className="px-6 py-2 bg-blue-600 text-white rounded-full shadow-md hover:bg-blue-700 transition-colors">
                            Cetak Kontrak
                        </button>
                    </footer>
                )}
            </Modal>
        </div>
    );
};

// --- Tampilan Review (Manajemen Data) ---
const ReviewView = ({ scriptUrl }) => {
    const [data, setData] = useState([]);
    const [activeTab, setActiveTab] = useState('pemesanan');
    const [loading, setLoading] = useState(false);
    const [toast, setToast] = useState({ message: '', type: '' });
    
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [selectedEntry, setSelectedEntry] = useState(null);
    const [agreementModal, setAgreementModal] = useState({ show: false, title: '', content: '' });

    const [globalSearchTerm, setGlobalSearchTerm] = useState('');
    const [sortColumn, setSortColumn] = useState('Timestamp');
    const [sortDirection, setSortDirection] = useState('desc');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const fetchData = useCallback(async (formType) => {
        setLoading(true);
        try {
            const response = await fetch(`${scriptUrl}?formType=${formType}`);
            if (!response.ok) throw new Error('Gagal mengambil data dari server.');
            const rawData = await response.json();
            setData(normalizeData(rawData));
        } catch (err) {
            setToast({ message: err.message, type: 'error' });
        } finally {
            setLoading(false);
        }
    }, [scriptUrl]);

    useEffect(() => { fetchData(activeTab); }, [activeTab, fetchData]);

    const filteredData = useMemo(() => {
        let result = [...data];
        if (globalSearchTerm) result = result.filter(entry => Object.values(entry).some(val => String(val).toLowerCase().includes(globalSearchTerm.toLowerCase())));
        if (sortColumn) result.sort((a, b) => {
            const aVal = a[sortColumn] || '';
            const bVal = b[sortColumn] || '';
            if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
            if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
            return 0;
        });
        return result;
    }, [data, globalSearchTerm, sortColumn, sortDirection]);

    const paginatedData = useMemo(() => filteredData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage), [filteredData, currentPage]);
    const totalPages = Math.ceil(filteredData.length / itemsPerPage);
    
    const handleAction = (action, entry) => {
        setSelectedEntry(entry);
        if (action === 'detail') setShowDetailModal(true);
        if (action === 'edit') setShowEditModal(true);
        if (action === 'delete') setShowDeleteModal(true);
    };

    const handleSave = async (updatedEntry) => { 
        // Placeholder for save logic - replace with actual API call
        console.log("Saving data:", updatedEntry); 
        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 500)); 
        setToast({ message: 'Data berhasil diperbarui!', type: 'success' }); 
        setShowEditModal(false); 
        fetchData(activeTab); 
    };
    const handleDelete = async () => { 
        // Placeholder for delete logic - replace with actual API call
        console.log("Deleting entry:", selectedEntry);
        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 500)); 
        setToast({ message: 'Data berhasil dihapus!', type: 'success' }); 
        setShowDeleteModal(false); 
        fetchData(activeTab); 
    };
    
    const handlePrintDetail = () => {
        if (!selectedEntry) return;
        const printWindow = window.open('', '_blank');
        const detailHtml = generateDetailHtml(selectedEntry);
        printWindow.document.write(`
            <!DOCTYPE html>
            <html lang="id">
            <head>
                <title>Detail Data ${selectedEntry.type}</title>
                <script src="https://cdn.tailwindcss.com"></script>
                <style>
                    body { font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"; padding: 2rem; color: #1a202c; }
                    .prose { max-width: none; }
                    @media print { body { background: none; } }
                </style>
            </head>
            <body class="prose max-w-none">
                ${detailHtml}
            </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
    };

    const handlePrintContract = () => {
        const printWindow = window.open('', '_blank');
        const contractContent = agreementModal.content;
        printWindow.document.write(`
            <!DOCTYPE html>
            <html lang="id">
            <head>
                <title>Kontrak Layanan</title>
                <script src="https://cdn.tailwindcss.com"></script>
                <style>
                    body { font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"; padding: 2rem; color: #1a202c; }
                    .prose { max-width: none; }
                    @media print { body { background: none; } }
                </style>
            </head>
            <body class="prose max-w-none">
                ${contractContent}
            </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
    };
    
    const openAgreementModal = useCallback((type) => {
        let title = '';
        let content = '';
        const clientName = selectedEntry?.['Nama Pemesan'] || 'Klien (Pemesan Jasa)';
        let agreementDate = selectedEntry?.['Tanggal Acara'] ? formatDate(selectedEntry['Tanggal Acara']) : '[Tanggal Belum Ditentukan]';

        switch (type) {
            case 'client-agreement':
                title = 'Persetujuan Klien';
                content = `
                    <h1 class="text-2xl font-bold mb-4">Persetujuan Klien</h1>
                    <p>Dengan ini, klien menyetujui bahwa:</p>
                    <ul class="list-disc list-inside mt-2 space-y-1">
                        <li>Semua informasi yang diberikan dalam formulir ini adalah benar dan akurat.</li>
                        <li>Klien telah memahami dan menyetujui ruang lingkup layanan yang dipilih.</li>
                        <li>Klien bertanggung jawab penuh atas keaslian dan keabsahan dokumen atau informasi yang dilampirkan.</li>
                        <li>Klien akan kooperatif dalam memberikan informasi tambahan yang diperlukan oleh FILANTROPI GRAFI.</li>
                        <li>FILANTROPI GRAFI berhak menolak atau membatalkan layanan jika ditemukan ketidaksesuaian atau pelanggaran terhadap persetujuan ini.</li>
                    </ul>
                `;
                break;
            case 'terms':
                title = 'Syarat & Ketentuan';
                content = `
                    <h1 class="text-2xl font-bold mb-4">Syarat & Ketentuan</h1>
                    <p>Harap baca syarat dan ketentuan berikut dengan seksama sebelum menggunakan layanan kami:</p>
                    <ul class="list-disc list-inside mt-2 space-y-1">
                        <li><strong>Pembayaran:</strong> Pembayaran downpayment wajib dilakukan sesuai dengan kesepakatan awal untuk mengkonfirmasi pemesanan. Sisa pembayaran akan diatur kemudian.</li>
                        <li><strong>Pembatalan:</strong> Pembatalan layanan setelah pembayaran downpayment dapat dikenakan biaya pembatalan sesuai kebijakan FILANTROPI GRAFI.</li>
                        <li><strong>Perubahan Jadwal:</strong> Perubahan jadwal harus dikomunikasikan setidaknya H-7 acara. Perubahan mendadak dapat dikenakan biaya tambahan.</li>
                        <li><strong>Hak Cipta:</strong> Hak cipta atas hasil karya tetap menjadi milik FILANTROPI GRAFI. Penggunaan komersial tanpa izin tertulis tidak diperkenankan.</li>
                        <li><strong>Privasi:</strong> FILANTROPI GRAFI berkomitmen menjaga kerahasiaan data pribadi klien.</li>
                        <li><strong>Revisi:</strong> Jumlah revisi yang diperbolehkan akan diatur dalam perjanjian kontrak. Revisi di luar ketentuan dapat dikenakan biaya tambahan.</li>
                        <li><strong>Publikasi:</strong> FILANTROPI GRAFI berhak menggunakan hasil karya untuk keperluan portofolio dan promosi, kecuali ada perjanjian khusus yang melarangnya.</li>
                    </ul>
                    <p class="mt-4">Dengan melanjutkan, Anda dianggap telah membaca, memahami, dan menyetujui semua syarat dan ketentuan ini.</p>
                `;
                break;
            case 'contract':
                title = 'PERJANJIAN KONTRAK LAYANAN FOTO & VIDEO';
                content = `
                    <h1 class="text-3xl font-bold text-center mb-8">PERJANJIAN KONTRAK LAYANAN FOTO & VIDEO</h1>
                    <p><strong>FILANTROPI GRAFI</strong> (Penyedia Jasa) dan <strong>${clientName}</strong> (pemesan)</p>
                    <p>Tanggal Persetujuan: ${agreementDate}</p>
                    <br><h4><strong>Pasal 1: Lingkup Pekerjaan</strong></h4>
                    <p>Penyedia Jasa akan menyediakan layanan fotografi dan/atau videografi sesuai paket yang dipilih oleh Klien. Rincian layanan termasuk:<ul><li>Durasi dokumentasi</li><li>Jumlah kru fotografer/videografer</li><li>Jenis output (foto digital, album cetak, video highlight, dll.)</li><li>Estimasi waktu pengerjaan dan penyerahan hasil</li></ul>Lampiran teknis dan rundown akan menjadi bagian yang tidak terpisahkan dari kontrak ini.</p>
                    <br><h4><strong>Pasal 2: Jadwal dan Lokasi</strong></h4>
                    <p>Klien wajib memberikan informasi detail tentang jadwal dan lokasi acara minimal 7 hari sebelum hari H. Perubahan jadwal atau lokasi hanya akan diterima jika disampaikan secara tertulis dan disetujui bersama. Keterlambatan dalam pemberian informasi dapat berdampak pada penurunan kualitas layanan dan bukan menjadi tanggung jawab Penyedia Jasa.</p>
                    <br><h4><strong>Pasal 3: Pembayaran</strong></h4>
                    <p>Biaya total layanan akan dituangkan dalam invoice terpisah. Ketentuan pembayaran:<ul><li>Down Payment (DP) sebesar 30% dari total biaya dibayarkan saat tanda tangan kontrak.</li><li>Pelunasan wajib dilakukan maksimal H+5 dari tanggal acara atau sebelum hasil akhir diserahkan.</li><li>Down Payment tidak dapat dikembalikan apabila pembatalan dilakukan oleh Klien.</li></ul>Jika Klien tidak melakukan pelunasan dalam waktu 14 hari setelah acara dan tidak dapat dihubungi, Penyedia Jasa berhak:<ul><li>Menunda penyerahan hasil</li><li>Menghapus arsip file setelah 60 hari</li><li>Menerapkan denda keterlambatan sesuai ketentuan</li></ul></p>
                    <br><h4><strong>Pasal 4: Hasil Karya</strong></h4>
                    <p>Hasil karya akan diserahkan dalam bentuk digital (Google Drive/USB/Online Gallery) dan/atau fisik sesuai paket. Estimasi waktu pengerjaan adalah 30-60 hari kerja sejak acara berlangsung. Penyedia Jasa akan menyimpan file cadangan selama maksimal 60 hari setelah penyerahan. Apabila file rusak atau hilang setelah penyerahan karena kesalahan Klien (hapus sendiri, kehilangan file, dll.), maka:<ul><li>Penyedia Jasa tidak berkewajiban untuk menyediakan kembali file</li><li>Biaya pemulihan akan dibebankan pada Klien jika file masih tersedia di arsip</li></ul>If file hilang/rusak karena kesalahan teknis dari Penyedia Jasa, maka Klien berhak atas:<ul><li>Kompensasi maksimal 100% dari nilai pembayaran</li><li>Dan/atau mengganti kerugian dengan kesepakatan bersama</li></ul></p>
                    <br><h4><strong>Pasal 5: Revisi</strong></h4>
                    <p>Klien berhak atas 3 kali revisi minor dalam waktu maksimal 7 hari setelah hasil diserahkan. Revisi minor mencakup: penggantian lagu, urutan klip, filter warna minor, dan cropping. Revisi mayor seperti penambahan footage, penggantian narasi, atau editing ulang akan dikenakan biaya tambahan. Permintaan revisi di luar waktu yang ditentukan dianggap tidak berlaku.</p>
                    <br><h4><strong>Pasal 6: Force Majeure</strong></h4>
                    <p>Kedua belah pihak dibebaskan dari tanggung jawab jika terjadi kejadian luar biasa di luar kendali (bencana alam, kerusuhan, kecelakaan, sakit mendadak, dll.). Dalam hal ini, jadwal dan kewajiban dapat dinegosiasikan ulang secara adil.</p>
                    <br><h4><strong>Pasal 7: Tanggung Jawab Klien</strong></h4>
                    <p>Klien wajib menyediakan akomodasi dan konsumsi bagi kru apabila lokasi jauh dari domisili atau berlangsung lebih dari 5 jam. Klien wajib memberikan akses tanpa hambatan selama dokumentasi berlangsung. Jika Klien atau pihak ketiga mengganggu proses dokumentasi (membatasi akses, mengatur secara berlebihan, atau intervensi teknis), maka hasil dokumentasi menjadi tanggung jawab bersama.</p>
                    <br><h4><strong>Pasal 8: Ketidakhadiran dan Komunikasi</strong></h4>
                    <p>Apabila Klien tidak memberikan kabar atau tidak hadir tanpa alasan yang sah:<ul><li>Jadwal layanan akan dibatalkan sepihak setelah 2 kali upaya konfirmasi gagal</li><li>DP dianggap hangus</li></ul>Jika komunikasi dari Klien berhenti sebelum pelunasan:<ul><li>Penyedia Jasa berhak menghentikan proses pengolahan hasil</li><li>Hak akses terhadap hasil dokumentasi akan ditangguhkan</li></ul></p>
                    <br><h4><strong>Pasal 9: Hak Cipta dan Penggunaan</strong></h4>
                    <p>Hak cipta hasil karya dimiliki oleh Penyedia Jasa. Klien memiliki hak penuh untuk menggunakan hasil dokumentasi untuk keperluan pribadi. Penyedia Jasa berhak menggunakan hasil karya untuk portofolio, promosi, dan publikasi, kecuali disepakati lain secara tertulis.</p>
                    <br><h4><strong>Pasal 10: Penyelesaian Sengketa</strong></h4>
                    <p>Semua sengketa akan diupayakan melalui musyawarah mufakat. Jika tidak tercapai, maka akan diselesaikan melalui jalur hukum sesuai hukum Republik Indonesia.</p>
                    <br><h4><strong>Penutup</strong></h4>
                    <p>Perjanjian ini berlaku sejak ditandatangani oleh kedua belah pihak dan akan berakhir setelah seluruh kewajiban dipenuhi. Dengan menandatangani, kedua pihak menyatakan telah membaca, memahami, dan menyetujui seluruh isi kontrak.</p>
                `;
                break;
            default:
                title = 'Dokumen Tidak Dikenal';
                content = '<p>Konten dokumen ini tidak tersedia.</p>';
        }
        setAgreementModal({ show: true, title, content });
        setShowDetailModal(false); 
    }, [selectedEntry]);

    return (
        <div className="p-4 sm:p-6 lg:p-8">
            <Toast message={toast.message} type={toast.type} onDismiss={() => setToast({ message: '', type: '' })} />
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Manajemen Data</h1>
            <p className="text-gray-600 mb-6">Kelola semua data pesanan, revisi, dan publikasi Anda di sini.</p>
            <div className="mb-6 flex space-x-2 border-b-2 border-blue-100">
                <button onClick={() => setActiveTab('pemesanan')} className={`px-5 py-3 font-semibold text-lg rounded-t-xl transition-all duration-300 ${activeTab === 'pemesanan' ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-600 hover:text-blue-600 hover:bg-blue-50'}`}>Pemesanan</button>
                <button onClick={() => setActiveTab('revisi')} className={`px-5 py-3 font-semibold text-lg rounded-t-xl transition-all duration-300 ${activeTab === 'revisi' ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-600 hover:text-blue-600 hover:bg-blue-50'}`}>Revisi</button>
                <button onClick={() => setActiveTab('publikasi')} className={`px-5 py-3 font-semibold text-lg rounded-t-xl transition-all duration-300 ${activeTab === 'publikasi' ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-600 hover:text-blue-600 hover:bg-blue-50'}`}>Publikasi</button>
            </div>
            <div className="mb-6 flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0">
                <input type="text" placeholder="Cari data..." value={globalSearchTerm} onChange={(e) => setGlobalSearchTerm(e.target.value)} className="w-full md:w-1/3 px-4 py-2 border border-gray-300 rounded-full shadow-sm focus:ring-blue-500 focus:border-blue-500 transition-all duration-200" />
                <div className="flex space-x-2">
                    <button onClick={() => fetchData(activeTab)} className="px-5 py-2 bg-gray-200 text-gray-800 rounded-full hover:bg-gray-300 transition-colors shadow-sm">Refresh</button>
                </div>
            </div>
            
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100">
                <div className="divide-y divide-gray-200">
                    {loading ? Array(5).fill(0).map((_, i) => <div key={i} className="h-20 bg-gray-100 animate-pulse"></div>) : paginatedData.map(entry => (
                        <div key={entry.Timestamp} onClick={() => handleAction('detail', entry)} className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between hover:bg-blue-50 cursor-pointer transition-colors duration-200">
                            <div className="mb-2 sm:mb-0">
                                <p className="font-semibold text-blue-700 text-lg">{entry['Nama Pemesan']}</p>
                                <p className="text-sm text-gray-600">{entry['Paket']} - {formatDate(entry['Tanggal Acara'])}</p>
                            </div>
                            <div className="flex items-center space-x-3">
                                <button onClick={(e) => { e.stopPropagation(); handleAction('detail', entry); }} className="p-2 text-gray-500 hover:bg-blue-100 hover:text-blue-600 rounded-full transition-colors"><Icon path="M15 12a3 3 0 11-6 0 3 3 0 016 0zM2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></button>
                                <button onClick={(e) => { e.stopPropagation(); handleAction('edit', entry); }} className="p-2 text-gray-500 hover:bg-yellow-100 hover:text-yellow-600 rounded-full transition-colors"><Icon path="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></button>
                                <button onClick={(e) => { e.stopPropagation(); handleAction('delete', entry); }} className="p-2 text-gray-500 hover:bg-red-100 hover:text-red-600 rounded-full transition-colors"><Icon path="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            
            {totalPages > 1 && (
                <div className="flex justify-center mt-6 space-x-2">
                    <button onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} disabled={currentPage === 1} className="px-4 py-2 rounded-full bg-gray-200 text-gray-800 disabled:opacity-50 hover:bg-gray-300 transition-colors">
                        <Icon path="M15 19l-7-7 7-7" className="w-5 h-5" />
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => (
                        <button key={i + 1} onClick={() => setCurrentPage(i + 1)} className={`px-4 py-2 rounded-full font-bold transition-colors ${currentPage === i + 1 ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-200 text-gray-800 hover:bg-gray-300'}`}>
                            {i + 1}
                        </button>
                    ))}
                    <button onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} disabled={currentPage === totalPages} className="px-4 py-2 rounded-full bg-gray-200 text-gray-800 disabled:opacity-50 hover:bg-gray-300 transition-colors">
                        <Icon path="M9 5l7 7-7 7" className="w-5 h-5" />
                    </button>
                </div>
            )}

            <Modal show={showDetailModal} onClose={() => setShowDetailModal(false)} title={`Detail ${selectedEntry?.type}`} footer={
                <>
                    <button onClick={() => openAgreementModal('client-agreement')} className="px-5 py-2 text-sm bg-gray-600 text-white rounded-full hover:bg-gray-700 transition-colors shadow-md">Persetujuan Klien</button>
                    <button onClick={() => openAgreementModal('terms')} className="px-5 py-2 text-sm bg-yellow-500 text-white rounded-full hover:bg-yellow-600 transition-colors shadow-md">Syarat & Ketentuan</button>
                    {activeTab === 'pemesanan' && <button onClick={() => openAgreementModal('contract')} className="px-5 py-2 text-sm bg-green-600 text-white rounded-full hover:bg-green-700 transition-colors shadow-md">Kontrak Lengkap</button>}
                    <button onClick={handlePrintDetail} className="px-5 py-2 text-sm bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-colors shadow-md">
                        <Icon path="M17 17H7V6a1 1 0 011-1h6a1 1 0 011 1v11zM7 11v6m10-6v6m0 0a1 1 0 001-1V6a1 1 0 00-1-1h-6a1 1 0 00-1 1v11a1 1 0 001 1h6z" className="w-4 h-4 mr-2 inline" />
                        Cetak Detail
                    </button>
                </>
            }>
                <DetailContent entry={selectedEntry} />
            </Modal>
            <Modal show={agreementModal.show} onClose={() => setAgreementModal({ show: false, title: '', content: '' })} title={agreementModal.title}>
                <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: agreementModal.content }} />
                {agreementModal.title === 'PERJANJIAN KONTRAK LAYANAN FOTO & VIDEO' && (
                    <footer className="flex justify-end mt-6 pt-5 border-t border-gray-200">
                        <button onClick={handlePrintContract} className="px-6 py-2 bg-blue-600 text-white rounded-full shadow-md hover:bg-blue-700 transition-colors">
                            Cetak Kontrak
                        </button>
                    </footer>
                )}
            </Modal>
            <EditModal show={showEditModal} onClose={() => setShowEditModal(false)} entry={selectedEntry} activeTab={activeTab} onSave={handleSave} />
            <Modal show={showDeleteModal} onClose={() => setShowDeleteModal(false)} title="Konfirmasi Hapus">
                <p className="text-gray-700">Apakah Anda yakin ingin menghapus data untuk <strong className="text-blue-700">{selectedEntry?.['Nama Pemesan']}</strong>? Tindakan ini tidak dapat dibatalkan.</p>
                <footer className="flex justify-end space-x-3 mt-6 pt-5 border-t border-gray-200">
                    <button onClick={() => setShowDeleteModal(false)} className="px-6 py-2 bg-gray-200 text-gray-800 rounded-full hover:bg-gray-300 transition-colors shadow-sm">Batal</button>
                    <button onClick={handleDelete} className="px-6 py-2 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors shadow-md">Ya, Hapus</button>
                </footer>
            </Modal>
        </div>
    );
};

// --- Komponen Utama Aplikasi ---
const App = () => {
    const [view, setView] = useState('dashboard');
    const scriptUrl = "https://script.google.com/macros/s/AKfycbwhe4K8CaMqyXlJIE9GvUYlLol1_AL-RkZSBANfFDExvBOK1P28duB-deqO0bIXh1Bo/exec"; 
    
    const navItems = [
        { name: 'dashboard', label: 'Dashboard', icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" },
        { name: 'review', label: 'Manajemen Data', icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" },
    ];

    return (
        <div className="flex flex-col md:flex-row font-sans bg-gray-100 min-h-screen text-gray-900">
            <aside className="bg-white text-gray-800 w-full md:w-64 md:h-screen md:shadow-lg z-40 flex-shrink-0 rounded-r-xl md:rounded-b-none">
                <div className="p-6 hidden md:flex flex-col items-center border-b border-gray-100">
                    <img src="https://placehold.co/100x100/3b82f6/ffffff?text=FG" alt="Logo" className="h-16 w-16 mb-3 rounded-full shadow-lg border-2 border-blue-500" />
                    <h1 className="text-xl font-bold text-gray-800">Filantropi Grafi</h1>
                </div>
                <nav className="flex flex-row md:flex-col justify-around md:justify-start p-2 md:p-4 md:space-y-2">
                    {navItems.map(item => (
                        <button key={item.name} onClick={() => setView(item.name)} className={`group flex items-center p-3 rounded-xl transition-all duration-300 w-full 
                            ${view === item.name ? 'bg-blue-600 text-white shadow-md transform scale-105' : 'text-gray-600 hover:bg-blue-50 hover:text-blue-600'}`}>
                            <Icon path={item.icon} className={`w-6 h-6 ${view === item.name ? 'text-white' : 'text-gray-500 group-hover:text-blue-600'}`} />
                            <span className="ml-3 font-semibold hidden md:block">{item.label}</span>
                        </button>
                    ))}
                </nav>
            </aside>
            <main className="flex-1 overflow-auto pb-20 md:pb-0">
                {view === 'dashboard' ? <DashboardView scriptUrl={scriptUrl} /> : <ReviewView scriptUrl={scriptUrl} />}
            </main>
            {/* Mobile Navigation Bar */}
            <nav className="fixed bottom-0 left-0 right-0 bg-white shadow-lg md:hidden flex justify-around p-2 border-t border-gray-200 z-50">
                {navItems.map(item => (
                    <button key={item.name} onClick={() => setView(item.name)} className={`flex flex-col items-center p-2 rounded-lg transition-colors 
                        ${view === item.name ? 'text-blue-600' : 'text-gray-500 hover:text-blue-600'}`}>
                        <Icon path={item.icon} className="w-6 h-6" />
                        <span className="text-xs mt-1">{item.label}</span>
                    </button>
                ))}
            </nav>
            {/* Tailwind CSS Customizations (for animations) */}
            <style>
                {`
                @keyframes fade-in {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                @keyframes zoom-in {
                    from { transform: scale(0.95); opacity: 0; }
                    to { transform: scale(1); opacity: 1; }
                }
                @keyframes fade-in-down {
                    from { opacity: 0; transform: translateY(-20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in {
                    animation: fade-in 0.3s ease-out forwards;
                }
                .animate-zoom-in {
                    animation: zoom-in 0.3s ease-out forwards;
                }
                .animate-fade-in-down {
                    animation: fade-in-down 0.3s ease-out forwards;
                }
                `}
            </style>
        </div>
    );
};

export default App;
