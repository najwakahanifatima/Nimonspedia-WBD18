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
  - Home Page:
    <img width="1870" height="676" alt="image" src="https://github.com/user-attachments/assets/cd27d9b8-edf2-4695-a93c-5d7fd5be597d" />
    <img width="1859" height="733" alt="image" src="https://github.com/user-attachments/assets/0e86553e-b92a-434c-97eb-d44dc821407d" />
    <img width="1860" height="659" alt="image" src="https://github.com/user-attachments/assets/acb654e2-3161-45f0-a2d3-1720709da52c" />
  - Detail Product:
    <img width="1869" height="821" alt="image" src="https://github.com/user-attachments/assets/cb4f40be-86ba-4131-af27-71fcb17d6217" />
    <img width="1863" height="582" alt="image" src="https://github.com/user-attachments/assets/54f9b159-7077-4122-892a-957bc8a24d8a" />
  - Keranjang:
    <img width="1870" height="565" alt="image" src="https://github.com/user-attachments/assets/85b0fc7a-8cc1-47e4-8c79-a565e3099a7e" />
    <img width="1869" height="552" alt="image" src="https://github.com/user-attachments/assets/5f291a1e-c825-435d-a0be-0ec9e1b1233d" />
  - Check Out:
    <img width="1864" height="817" alt="image" src="https://github.com/user-attachments/assets/94758e0d-a975-4ee8-8d52-6a97e667cf5f" />
    <img width="1865" height="562" alt="image" src="https://github.com/user-attachments/assets/604b27b0-4e05-4be5-aaab-806c102412fb" />
  - Profil:
    <img width="1870" height="818" alt="image" src="https://github.com/user-attachments/assets/3cdad4f4-0d18-4662-9c06-335d8b7028fa" />
  - Edit-Profil:
    <img width="1869" height="821" alt="image" src="https://github.com/user-attachments/assets/267a6fae-d86e-4b3a-a4f7-d8043d4de76b" />
  - Change-Password:
    <img width="1870" height="819" alt="image" src="https://github.com/user-attachments/assets/be842728-f0ba-4c4d-9043-e736974d7823" />
  - Order-History:
    <img width="1867" height="559" alt="image" src="https://github.com/user-attachments/assets/14974cde-552e-48fd-8b83-02af526953a1" />
    <img width="1868" height="553" alt="image" src="https://github.com/user-attachments/assets/d2daa356-a274-486d-a738-03a4463fb91a" />

- Sebagai SELLER:
  - Dashboard:
    <img width="1871" height="796" alt="image" src="https://github.com/user-attachments/assets/2291ed57-ddb3-4d52-97ff-d9d664909e2c" />
    <img width="1862" height="389" alt="image" src="https://github.com/user-attachments/assets/1a08f0fe-3fee-4cdf-b9b5-b0362fee7fc3" />
  - Tambah Product:
    <img width="1874" height="794" alt="image" src="https://github.com/user-attachments/assets/6c1ebca8-97fb-4eb9-adb8-f061e8aeb1a7" />
    <img width="1860" height="674" alt="image" src="https://github.com/user-attachments/assets/ae9e3dbf-3793-4116-8693-d50d1299e914" />
    <img width="1870" height="252" alt="image" src="https://github.com/user-attachments/assets/06095808-f8eb-4b77-acbc-b4c6792c89ae" />
  - Product:
    <img width="1890" height="815" alt="image" src="https://github.com/user-attachments/assets/a8f40f02-cf3a-4c12-82f9-e09667cbfcf9" />
  - Order:
    <img width="1887" height="819" alt="image" src="https://github.com/user-attachments/assets/1a9c05ee-c98c-45ac-af01-3c232bf722ef" />






  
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
