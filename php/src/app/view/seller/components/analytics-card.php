<link rel="stylesheet" href="/public/css/alert.css">

<div class="analytics-export-section">
    <div class="analytics-card">
        <div class="analytics-content">
            <div class="analytics-text">
                <h3>
                    Lihat Analisis Tokomu Selama <span>  </span>     
                    <select id="exportTimeRange" class="period-select-inline">
                        <option value="30">30 Hari Terakhir</option>
                        <option value="90">3 Bulan Terakhir</option>
                        <option value="180">6 Bulan Terakhir</option>
                        <option value="365">1 Tahun Terakhir</option>
                        <option value="all">Dari Awal</option>
                    </select>
                </h3>
                <p>Analisis meliputi performa produk, data penjualan, customer behavior, dan trend bulanan untuk membantu pengembangan bisnis</p>
            </div>
            <div class="analytics-actions">
                <div class="export-buttons">
                    <button class="btn-export" id="exportCsvBtn">
                        Export CSV
                    </button>
                    <button class="btn-export" id="exportExcelBtn">
                        Export Excel
                    </button>
                </div>
            </div>
        </div>
    </div>
</div>
<script src="/public/javascript/alert.js"></script>