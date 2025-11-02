# Deskripsi Aplikasi Web 
Nimonspedia adalah sebuah platform e-commerce yang dibangun sebagai Tugas Besar Milestone 1 untuk mata kuliah IF3110 Web Based Development. Aplikasi ini memfasilitasi proses jual beli dengan dua peran utama: Buyer dan Seller. Fungsionalitas utama untuk Buyer mencakup autentikasi , manajemen saldo , penemuan produk dengan fitur pencarian dan filter , keranjang belanja yang persisten , serta alur checkout dan riwayat pemesanan. Bagi Seller, mencakup autentikasi, fitur untuk mengelola produk (tambah, edit, soft delete) serta mengelola pesanan yang masuk (approve, reject, dan atur pengiriman). Sesuai spesifikasi, proyek ini dibangun murni menggunakan PHP untuk server-side dan HTML, CSS, serta JavaScript murni untuk client-side, tanpa bantuan framework. Aplikasi ini menggunakan database relasional (PostgreSQL), memanfaatkan AJAX untuk request secara asinkron , dan dikonfigurasi untuk dapat dijalankan sepenuhnya menggunakan Docker.

# Daftar Requirement
- Docker
# Cara Instalasi
- Install Docker Desktop Melalui https://docs.docker.com/desktop/
# Cara Menjalankan Server
- Menjalankan Server:
  - docker-compose up -d --build
  - docker compose up
- Menghentikan Server:
  - docker compose down
# Tangkapan Layar Tampilan Aplikasi 
- Sebagai Guest:
  - Home Page:
    <img width="1873" height="663" alt="image" src="https://github.com/user-attachments/assets/7476e7b4-3182-400b-ad8a-aec9151c852b" />
    <img width="1865" height="732" alt="image" src="https://github.com/user-attachments/assets/727245f0-2311-4d97-98db-04d4641dadac" />
    <img width="1871" height="644" alt="image" src="https://github.com/user-attachments/assets/420b0147-37ea-44a6-9aa5-810da9d46cdb" />

  - Detail Product:
    <img width="1868" height="821" alt="image" src="https://github.com/user-attachments/assets/469fb46d-376d-4500-a27a-eb72dcea84db" />
    <img width="1863" height="569" alt="image" src="https://github.com/user-attachments/assets/feba7a0e-81c2-4261-80ad-05dcfda1aa77" />
    
  - Login:
    <img width="1887" height="818" alt="image" src="https://github.com/user-attachments/assets/7aa86201-0e71-4ac2-b7ca-70f9fa5b851c" />

  - Register:
    <img width="1865" height="817" alt="image" src="https://github.com/user-attachments/assets/e9657463-3907-4e2b-8a49-43a7f356a362" />
    <img width="1867" height="197" alt="image" src="https://github.com/user-attachments/assets/bd81bff1-dc90-4b4e-95c9-5458f4b394ac" />
  - Register-toko:
    <img width="1870" height="823" alt="image" src="https://github.com/user-attachments/assets/f0f364d8-442b-46b2-a02d-4fd3fb7d8059" />
    <img width="1868" height="124" alt="image" src="https://github.com/user-attachments/assets/14d83efe-a2a9-4076-bd1c-3d92209c9ca0" />

- Sebagai BUYER:
- Sebagai SELLER:
# Pembagian Tugas
- Server-Side:
  - Login: 13523103
  - Register: 13523103
  - Navbar: 13523103
  - Footer: 13523103
  - Profile: 13523103
  - Error handling dan State Indicator: 13523103
  - Product Discovery: 13523043
  - Detail Produk: 13523043
  - Detail store: 13523043
  - Shopping Cart: 13523043
  - Checkout: 13523043
  - Order History: 13523043
  - Dashboard: 13523049
  - Product Management: 13523049
  - Add Product: 13523049
  - Edit Product: 13523049
  - Order Management: 13523049
  - Data Export: 13523049
  - Advanced Search: 13523103
- Client-Side:
  - Login: 13523103
  - Register: 13523103
  - Navbar: 13523103
  - Footer: 13523103
  - Profile: 13523103
  - Error handling dan State Indicator: 13523103
  - Product Discovery: 13523043
  - Detail Produk: 13523043
  - Detail store: 13523043
  - Shopping Cart: 13523043
  - Checkout: 13523043
  - Order History: 13523043
  - Dashboard: 13523049
  - Product Management: 13523049
  - Add Product: 13523049
  - Edit Product: 13523049
  - Order Management: 13523049
  - Data Export: 13523049
  - Advanced Search: 13523103
