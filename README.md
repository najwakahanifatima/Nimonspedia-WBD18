<div align="center"> 
    <img width="804" height="133" alt="image" src="/php/src/public/img/nimonspedia.svg" />
    <h1>Milestone 1 - IF3110 Web Based Development</h1> 
    <h3>E-Commerce Website: Nimonspedia</h3> 
    <p align="center">
      <img src="https://img.shields.io/badge/Status-Production-green?style=flat-square" alt="Status"/>
      <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black" alt="JavaScript"/>
      <img src="https://img.shields.io/badge/PHP-777BB4?style=flat-square&logo=php&logoColor=white" alt="PHP"/>
      <img src="https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white" alt="HTML5"/>
      <img src="https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white" alt="CSS3"/>
    </p>
</div>

# Deskripsi Aplikasi Web 
Nimonspedia adalah sebuah platform e-commerce yang dibangun sebagai Tugas Besar Milestone 1 untuk mata kuliah IF3110 Web Based Development. Aplikasi ini memfasilitasi proses jual beli dengan dua peran utama: Buyer dan Seller. Fungsionalitas utama untuk Buyer mencakup autentikasi, manajemen saldo, penemuan produk dengan fitur pencarian dan filter, keranjang belanja yang persisten, serta alur checkout dan riwayat pemesanan. Bagi Seller, fitur yang disediakan mencakup autentikasi, fitur untuk mengelola produk (tambah, edit, soft delete) serta mengelola pesanan yang masuk (approve, reject, dan atur pengiriman). Sesuai spesifikasi, proyek ini dibangun murni menggunakan PHP untuk server-side dan HTML, CSS, serta JavaScript murni untuk client-side, tanpa bantuan framework. Aplikasi ini menggunakan database relasional (PostgreSQL), memanfaatkan AJAX untuk request secara asinkron, dan dikonfigurasi untuk dapat dijalankan sepenuhnya menggunakan Docker.

# Daftar Requirement
- Docker
# Cara Instalasi
- Install Docker Desktop Melalui https://docs.docker.com/desktop/
# Cara Menjalankan Server
- Clone repository
  ```bash
    git clone https://github.com/Labpro-22/milestone-1-tugas-besar-if-3110-web-based-development-k01-18.git
  ```
- Install dependencies:
  ```bash
    cd node
    npm install
  ```
  ```bash
    cd php
    composer install
  ```
- Build react:
  ```bash
    cd react
    npm run build
  ```
- Menjalankan Server: masuk ke root directory lalu jalankan docker:
  ```bash
    docker-compose up -d --build
    docker compose up
  ```
- Menghentikan Server:
  ```bash
    docker-compose down
  ```
# Tangkapan Layar Tampilan Aplikasi 
## Guest
<table>
  <thead>
    <tr>
      <th>Page</th>
      <th>Desktop</th>
      <th>Mobile</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Home Page</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="1873" height="663" alt="image" src="https://github.com/user-attachments/assets/7476e7b4-3182-400b-ad8a-aec9151c852b" />
          <img width="1865" height="732" alt="image" src="https://github.com/user-attachments/assets/727245f0-2311-4d97-98db-04d4641dadac" />
          <img width="1871" height="644" alt="image" src="https://github.com/user-attachments/assets/420b0147-37ea-44a6-9aa5-810da9d46cdb" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="424" height="927" alt="image" src="https://github.com/user-attachments/assets/cf137ed7-a46e-4971-a960-dff5d8af1325" />
          <img width="422" height="930" alt="image" src="https://github.com/user-attachments/assets/993763ba-7755-4912-a390-a2dd9c487c89" />
        </div>
      </td>
    </tr>
    <tr>
      <td>Detail Product</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="1868" height="821" alt="image" src="https://github.com/user-attachments/assets/469fb46d-376d-4500-a27a-eb72dcea84db" />
          <img width="1863" height="569" alt="image" src="https://github.com/user-attachments/assets/feba7a0e-81c2-4261-80ad-05dcfda1aa77" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="423" height="928" alt="image" src="https://github.com/user-attachments/assets/b9ec19f0-8c28-4eed-a859-a6cc055d2d5c" />
          <img width="424" height="927" alt="image" src="https://github.com/user-attachments/assets/d4ef6efd-c535-4e96-835d-4964a836c94f" />
          <img width="430" height="923" alt="image" src="https://github.com/user-attachments/assets/a5fe58dc-a08c-430d-aaf0-0f8beeec98f2" />
        </div>
      </td>
    </tr>
    <tr>
      <td>Login</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="1887" height="818" alt="image" src="https://github.com/user-attachments/assets/7aa86201-0e71-4ac2-b7ca-70f9fa5b851c" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="419" height="923" alt="image" src="https://github.com/user-attachments/assets/139070a6-f816-4745-b6ea-9d0d2abe3dab" />
        </div>
      </td>
    </tr>
    <tr>
      <td>Register</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="1865" height="817" alt="image" src="https://github.com/user-attachments/assets/e9657463-3907-4e2b-8a49-43a7f356a362" />
          <img width="1867" height="197" alt="image" src="https://github.com/user-attachments/assets/bd81bff1-dc90-4b4e-95c9-5458f4b394ac" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="423" height="921" alt="image" src="https://github.com/user-attachments/assets/f6837bd3-c782-4864-8cd6-28c80157d101" />
        </div>
      </td>
    </tr>
    <tr>
      <td>Register-toko</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="1870" height="823" alt="image" src="https://github.com/user-attachments/assets/f0f364d8-442b-46b2-a02d-4fd3fb7d8059" />
          <img width="1868" height="124" alt="image" src="https://github.com/user-attachments/assets/14d83efe-a2a9-4076-bd1c-3d92209c9ca0" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="426" height="931" alt="image" src="https://github.com/user-attachments/assets/01743fe3-40ef-4a22-ac2a-549980b14473" />
        </div>
      </td>
    </tr>
  </tbody>
</table>

## Buyer
  <table>
  <thead>
    <tr>
      <th>Page</th>
      <th>Desktop</th>
      <th>Mobile</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Home Page</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="1870" height="676" alt="image" src="https://github.com/user-attachments/assets/cd27d9b8-edf2-4695-a93c-5d7fd5be597d" />
          <img width="1859" height="733" alt="image" src="https://github.com/user-attachments/assets/0e86553e-b92a-434c-97eb-d44dc821407d" />
          <img width="1860" height="659" alt="image" src="https://github.com/user-attachments/assets/acb654e2-3161-45f0-a2d3-1720709da52c" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="427" height="918" alt="image" src="https://github.com/user-attachments/assets/c2c6d502-e2c5-41f0-b558-3810389c5811" />
        </div>
      </td>
    </tr>
    <tr>
      <td>Detail Product</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="1869" height="821" alt="image" src="https://github.com/user-attachments/assets/cb4f40be-86ba-4131-af27-71fcb17d6217" />
          <img width="1863" height="582" alt="image" src="https://github.com/user-attachments/assets/54f9b159-7077-4122-892a-957bc8a24d8a" />
          <img width="3600" height="1938" alt="image" src="https://github.com/user-attachments/assets/fc5d229b-d753-4d8e-a6d1-6064aa7b177b" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="429" height="921" alt="image" src="https://github.com/user-attachments/assets/4780e09f-e4e2-45a8-ae7a-1909ecb95602" />
          <img width="1152" height="1938" alt="image" src="https://github.com/user-attachments/assets/d17dc989-0008-4849-86dd-b4bed141069f" />
        </div>
      </td>
    </tr>
    <tr>
      <td>Keranjang</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="1870" height="565" alt="image" src="https://github.com/user-attachments/assets/85b0fc7a-8cc1-47e4-8c79-a565e3099a7e" />
          <img width="1869" height="552" alt="image" src="https://github.com/user-attachments/assets/5f291a1e-c825-435d-a0be-0ec9e1b1233d" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="428" height="922" alt="image" src="https://github.com/user-attachments/assets/6ced413a-f730-4240-bca4-6b037744e9ea" />
        </div>
      </td>
    </tr>
    <tr>
      <td>Check Out</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="1864" height="817" alt="image" src="https://github.com/user-attachments/assets/94758e0d-a975-4ee8-8d52-6a97e667cf5f" />
          <img width="1865" height="562" alt="image" src="https://github.com/user-attachments/assets/604b27b0-4e05-4be5-aaab-806c102412fb" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="421" height="926" alt="image" src="https://github.com/user-attachments/assets/f2decf0b-7958-44ad-bd4f-da700e386d17" />
          <img width="428" height="931" alt="image" src="https://github.com/user-attachments/assets/f0d2678d-1150-4acc-95bd-cf8b85b42987" />
        </div>
      </td>
    </tr>
    <tr>
      <td>Profil</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="1870" height="818" alt="image" src="https://github.com/user-attachments/assets/3cdad4f4-0d18-4662-9c06-335d8b7028fa" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="427" height="923" alt="image" src="https://github.com/user-attachments/assets/3e8b7323-6543-486d-9c75-4059406c883b" />
        </div>
      </td>
    </tr>
    <tr>
      <td>Edit-Profil</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="1869" height="821" alt="image" src="https://github.com/user-attachments/assets/267a6fae-d86e-4b3a-a4f7-d8043d4de76b" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="418" height="922" alt="image" src="https://github.com/user-attachments/assets/19487418-af9e-4de4-9e64-eb623a1b809b" />
        </div>
      </td>
    </tr>
    <tr>
      <td>Change-Password</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="1870" height="819" alt="image" src="https://github.com/user-attachments/assets/be842728-f0ba-4c4d-9043-e736974d7823" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="427" height="925" alt="image" src="https://github.com/user-attachments/assets/57267ef9-e970-4240-9074-b7238236dd88" />
        </div>
      </td>
    </tr>
    <tr>
      <td>Order-History</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="2826" height="1614" alt="image" src="https://github.com/user-attachments/assets/727f73da-5765-404c-a95c-6e1f65a0791d" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="424" height="922" alt="image" src="https://github.com/user-attachments/assets/d98b0a45-87c9-4a88-aa10-bce6dc1f67b3" />
          <img width="428" height="924" alt="image" src="https://github.com/user-attachments/assets/e04d13ac-a92d-4194-b431-c7480d1efe23" />
        </div>
      </td>
    </tr>
    <tr>
      <td>Chat</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="2877" height="1557" alt="image" src="https://github.com/user-attachments/assets/5005e915-d211-4092-a826-b2f4ef7bf26a" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
            <img width="399" height="849" alt="image" src="https://github.com/user-attachments/assets/b32935d7-c5b3-413d-9198-67a5ddcd0b5c" />
            <img width="392" height="848" alt="image" src="https://github.com/user-attachments/assets/05ea3aea-0a8e-4301-8ef4-2e419e258866" />
        </div>
      </td>
    </tr>
    <tr>
      <td>Auction/Lelang</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="2879" height="1557" alt="image" src="https://github.com/user-attachments/assets/12c1e3b1-4b42-4628-b310-48ca10f64605" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
           <img width="2829" height="1549" alt="image" src="https://github.com/user-attachments/assets/ae09da43-7684-4b30-9937-445cc80bf03f" />
        </div>
      </td>
    </tr>
    <tr>
      <td>Payment Gateway</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="2860" height="1544" alt="image" src="https://github.com/user-attachments/assets/7d9ae5c2-ab5a-4642-a7b1-325f17f10b02" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
           <img width="413" height="875" alt="image" src="https://github.com/user-attachments/assets/bb0e5eeb-c108-41f6-9aaa-228bc6f09118" />
        </div>
      </td>
    </tr>
    <tr>
      <td>Review</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="3600" height="1938" alt="image" src="https://github.com/user-attachments/assets/b36264d9-e5be-4dd9-9032-c792beb8ef6e" />
          <img width="3600" height="1938" alt="image" src="https://github.com/user-attachments/assets/034a51b3-0790-45b8-be52-748fdb8cbfc4" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
            <img width="1150" height="1938" alt="image" src="https://github.com/user-attachments/assets/096f9b66-fc6d-4bcd-ba32-367405adfa97" />
            <img width="1148" height="1938" alt="image" src="https://github.com/user-attachments/assets/39b4bf33-e24d-4144-beee-59e8d4d8c0cb" />
        </div>
      </td>
    </tr>
  </tbody>
</table>

## SELLER
<table>
  <thead>
    <tr>
      <th>Page</th>
      <th>Desktop</th>
      <th>Mobile</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Dashboard</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="1871" height="796" alt="image" src="https://github.com/user-attachments/assets/2291ed57-ddb3-4d52-97ff-d9d664909e2c" />
          <img width="1862" height="389" alt="image" src="https://github.com/user-attachments/assets/1a08f0fe-3fee-4cdf-b9b5-b0362fee7fc3" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="423" height="929" alt="image" src="https://github.com/user-attachments/assets/0dd35b68-51bc-4497-8b62-b9681a239e93" />
          <img width="426" height="932" alt="image" src="https://github.com/user-attachments/assets/a368f36c-ad34-4fd0-a105-ec359a7c2184" />
          <img width="426" height="929" alt="image" src="https://github.com/user-attachments/assets/90f973ab-c502-435d-adde-bacb5449cefe" />
        </div>
      </td>
    </tr>
    <tr>
      <td>Tambah Product</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="1874" height="794" alt="image" src="https://github.com/user-attachments/assets/6c1ebca8-97fb-4eb9-adb8-f061e8aeb1a7" />
          <img width="1860" height="674" alt="image" src="https://github.com/user-attachments/assets/ae9e3dbf-3793-4116-8693-d50d1299e914" />
          <img width="1870" height="252" alt="image" src="https://github.com/user-attachments/assets/06095808-f8eb-4b77-acbc-b4c6792c89ae" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="426" height="927" alt="image" src="https://github.com/user-attachments/assets/2fb5e373-87f5-4d27-a7b6-ae1e521619bf" />
          <img width="425" height="930" alt="image" src="https://github.com/user-attachments/assets/75cde848-2178-4ec9-8fdc-6e28d5914046" />
          <img width="423" height="927" alt="image" src="https://github.com/user-attachments/assets/b8ce7f66-38a9-4352-93fc-2f5974705a48" />
        </div>
      </td>
    </tr>
    <tr>
      <td>Product</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="1890" height="815" alt="image" src="https://github.com/user-attachments/assets/a8f40f02-cf3a-4c12-82f9-e09667cbfcf9" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="425" height="927" alt="image" src="https://github.com/user-attachments/assets/e3c3e282-b52d-4562-8544-5d1da602beec" />
        </div>
      </td>
    </tr>
    <tr>
      <td>Order</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="1887" height="819" alt="image" src="https://github.com/user-attachments/assets/1a9c05ee-c98c-45ac-af01-3c232bf722ef" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="425" height="933" alt="image" src="https://github.com/user-attachments/assets/a3f9b5a3-e332-43e8-b873-7aeb8b170268" />
        </div>
      </td>
    </tr>
    <tr>
      <td>Order</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="1887" height="819" alt="image" src="https://github.com/user-attachments/assets/1a9c05ee-c98c-45ac-af01-3c232bf722ef" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="425" height="933" alt="image" src="https://github.com/user-attachments/assets/a3f9b5a3-e332-43e8-b873-7aeb8b170268" />
        </div>
      </td>
    </tr>
    <tr>
      <td>Auction/Lelang</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="3600" height="1938" alt="image" src="https://github.com/user-attachments/assets/6a0caee0-d404-4c39-8a1a-988b1aeddb77" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="1120" height="1938" alt="image" src="https://github.com/user-attachments/assets/441501ff-c6be-447b-8f49-70772421d553" />
        </div>
      </td>
    </tr>
    <tr>
      <td>Detail Auction</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="3600" height="1938" alt="image" src="https://github.com/user-attachments/assets/ff338513-2892-4d03-abac-ee33dcc930c8" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="1150" height="1938" alt="image" src="https://github.com/user-attachments/assets/5e703500-a75d-4c31-b1ae-a8cf63f227d3" />
        </div>
      </td>
    </tr>
  </tbody>
</table>

## ADMIN
<table>
  <thead>
    <tr>
      <th>Page</th>
      <th>Desktop</th>
      <th>Mobile</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Home Page</td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="3600" height="1938" alt="image" src="https://github.com/user-attachments/assets/860ed9ee-941e-4b22-9531-a88360cb4eb6" />
        </div>
      </td>
      <td>
        <div style="display: flex; gap: 8px;">
          <img width="1150" height="1938" alt="image" src="https://github.com/user-attachments/assets/d8f34d38-70c8-4d6f-aef6-74e2e3d2ab21" />
        </div>
      </td>
    </tr>
  </tbody>
</table>

# Google Lighthouse
<table>
  <thead>
    <tr>
      <th>Page</th>
      <th>Hasil</th>
      <th>Perubahan</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Product Discovery</td>
      <td>
        <div style="display: flex; gap: 8px;">
            <img width="1764" height="1059" alt="image" src="https://github.com/user-attachments/assets/09a15fce-fdcf-476b-9ced-d4b3f7250029" />
            <img width="2877" height="1713" alt="Screenshot 2025-11-04 030852" src="https://github.com/user-attachments/assets/ce1fa00f-69b8-4f77-a42c-17d34ac4ec53" />
        </div>
      </td>
      <td> 
          Mengubah hero section image format dari svg menjadi png.
      </td>
    </tr>
    <tr>
      <td>Detail Produk</td>
      <td>
        <div style="display: flex; gap: 8px;">
            <img width="2862" height="1715" alt="Screenshot 2025-11-04 033102" src="https://github.com/user-attachments/assets/d7994550-b954-4a77-81fa-baa627a28736" />
            <img width="2877" height="1705" alt="Screenshot 2025-11-04 034743" src="https://github.com/user-attachments/assets/77283cdd-d023-4ea1-bdd5-653e02e24d65" />
        </div>
      </td>
      <td> 
          Mengubah penggunaan bbrp image assets dari svg ke png, menambah label untuk input quantity. Menambahkan cache control untuk css, png, jpg, jpeg, webp, svg.
      </td>
    </tr>
    <tr>
      <td>Store</td>
      <td>
        <div style="display: flex; gap: 8px;">
            <img width="2869" height="1715" alt="Screenshot 2025-11-04 034810" src="https://github.com/user-attachments/assets/b99675c4-c346-4783-af9a-60727c2c6401" />
        </div>
      </td>
      <td> 
          Tidak ada perubahan.
      </td>
    </tr>
    <tr>
      <td>Cart/Keranjang</td>
      <td>
        <div style="display: flex; gap: 8px;">
            <img width="1779" height="1048" alt="image" src="https://github.com/user-attachments/assets/e4fac391-df63-49ce-a049-39c67faee793" />
            <img width="2863" height="1714" alt="Screenshot 2025-11-04 035549" src="https://github.com/user-attachments/assets/1d77d1df-4607-4108-a01e-5b2fef24eaf5" />
        </div>
      </td>
      <td> 
          Menambahkan label pada checkbox.
      </td>
    </tr>
    <tr>
      <td>Checkout</td>
      <td>
        <div style="display: flex; gap: 8px;">
            <img width="2879" height="1713" alt="Screenshot 2025-11-04 035731" src="https://github.com/user-attachments/assets/984ab533-8dd0-4118-99da-17790411742c" />
            <img width="2878" height="1713" alt="Screenshot 2025-11-04 040055" src="https://github.com/user-attachments/assets/c170b14f-8070-41ac-91b4-96b6a3fab44d" />
        </div>
      </td>
      <td> 
          Menambahkan label pada checkbox.
      </td>
    </tr>
    <tr>
      <td>Order History</td>
      <td>
        <div style="display: flex; gap: 8px;">
            <img width="2862" height="1720" alt="Screenshot 2025-11-04 040201" src="https://github.com/user-attachments/assets/c59da0f2-eca8-4efd-bcfd-1dc05b37b9ed" />
        </div>
      </td>
      <td> 
          Tidak ada perubahan
      </td>
    </tr>
    <tr>
      <td>Cart/Keranjang</td>
      <td>
        <div style="display: flex; gap: 8px;">
            <img width="1779" height="1048" alt="image" src="https://github.com/user-attachments/assets/e4fac391-df63-49ce-a049-39c67faee793" />
            <img width="2863" height="1714" alt="Screenshot 2025-11-04 035549" src="https://github.com/user-attachments/assets/1d77d1df-4607-4108-a01e-5b2fef24eaf5" />
        </div>
      </td>
      <td> 
          Menambahkan label pada checkbox.
      </td>
    </tr>
    <tr>
      <td>Profile</td>
      <td>
        <div style="display: flex; gap: 8px;">
            <img width="2840" height="1610" alt="image" src="https://github.com/user-attachments/assets/d0109430-507c-48f6-9a70-f75f09520792" />
        </div>
      </td>
      <td> 
          Tidak ada perubahan.
      </td>
    </tr>
    <tr>
      <td>Edit Profile</td>
      <td>
        <div style="display: flex; gap: 8px;">
            <img width="2868" height="1704" alt="image" src="https://github.com/user-attachments/assets/5ab6965e-1129-498d-9c11-56d5c609abf5" />
        </div>
      </td>
      <td> 
          Tidak ada perubahan
      </td>
    </tr>
    <tr>
      <td>Login</td>
      <td>
        <div style="display: flex; gap: 8px;">
            <img width="2872" height="1709" alt="image" src="https://github.com/user-attachments/assets/8dfb89a8-4e45-4486-beba-2e593ab6bfde" />
        </div>
      </td>
      <td> 
          Tidak ada perubahan
      </td>
    </tr>
    <tr>
      <td>Register</td>
      <td>
        <div style="display: flex; gap: 8px;">
            <img width="2870" height="1708" alt="image" src="https://github.com/user-attachments/assets/8ec76477-1a3e-4026-9c97-50fd536a6e84" />
        </div>
      </td>
      <td> 
          Tidak ada perubahan
      </td>
    </tr>
    <tr>
      <td>Seller Dashboard</td>
      <td>
        <div style="display: flex; gap: 8px;">
            <img width="2861" height="1710" alt="image" src="https://github.com/user-attachments/assets/fe42e297-b9f4-4611-96f7-9fe5dd6a8719" />
        </div>
      </td>
      <td> 
          Tidak ada perubahan
      </td>
    </tr>
    <tr>
      <td>Seller Produk</td>
      <td>
        <div style="display: flex; gap: 8px;">
            <img width="2875" height="1719" alt="image" src="https://github.com/user-attachments/assets/56a95924-ed79-47b3-ad0a-19654417582e" />
        </div>
      </td>
      <td> 
          Tidak ada perubahan
      </td>
    </tr>
    <tr>
      <td>Seller Orders</td>
      <td>
        <div style="display: flex; gap: 8px;">
            <img width="2870" height="1712" alt="image" src="https://github.com/user-attachments/assets/94e94f6e-2c46-49c1-bb32-f50e63e063bc" />
        </div>
      </td>
      <td> 
          Tidak ada perubahan
      </td>
    </tr>
    <tr>
      <td>Seller Tambah Produk</td>
      <td>
        <div style="display: flex; gap: 8px;">
            <img width="2875" height="1709" alt="image" src="https://github.com/user-attachments/assets/cc0215e4-4440-48d3-9ee8-f5dcfad61b05" />
            <img width="2875" height="1702" alt="image" src="https://github.com/user-attachments/assets/5622d4a9-1a10-4400-b027-bbd11fa96894" />
        </div>
      </td>
      <td> 
          Menyesuaikan warna yang kurang kontras dan menambah aria labels untuk buttons pada elemen Quill.
      </td>
    </tr>
    <tr>
      <td>Auctions</td>
      <td>
        <div style="display: flex; gap: 8px;">
            <img width="3600" height="1938" alt="image" src="https://github.com/user-attachments/assets/c63840c3-ceae-4eaf-9979-8c6896011a2a" />
        </div>
      </td>
      <td> 
          Tidak ada perubahan
      </td>
    </tr>
    <tr>
      <td>Auction Detail</td>
      <td>
        <div style="display: flex; gap: 8px;">
            <img width="3600" height="1938" alt="image" src="https://github.com/user-attachments/assets/75a0a286-e288-4501-849d-90e208779384" />
        </div>
      </td>
      <td> 
          Tidak ada perubahan
      </td>
    </tr>
    <tr>
      <td>Admin</td>
      <td>
        <div style="display: flex; gap: 8px;">
            <img width="1665" height="713" alt="image" src="https://github.com/user-attachments/assets/f925e66f-2738-4640-90cd-2811511ea6b7" />
        </div>
      </td>
      <td> 
          Tidak ada perubahan
      </td>
    </tr>
  </tbody>
</table>

# Pembagian Tugas
<table class="developer-table" border="1" cellpadding="8" cellspacing="0">
  <thead>
    <tr>
      <th>NIM</th>
      <th>Nama</th>
      <th>Kontribusi</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>13523103</td>
      <td align="center">
        <a href="https://github.com/stevennowen">
          <img src="https://avatars.githubusercontent.com/stevennowen" width="80" style="border-radius: 50%;" /><br />
          <span><b>Steven Owen</span>
        </a>
      </td>
      <td>
        <strong>Server-Side:</strong> Login, Register, Navbar, Footer, Profile, Error handling dan State Indicator, Advanced Search<br>
        <strong>Client-Side:</strong> Login, Register, Navbar, Footer, Profile, Error handling dan State Indicator, Advanced Search<br>
        <strong>Milestone 2:</strong> Fe : admin, review & rating, navbar, Be : Feature access , review & rating, navbar, nginx, docker<br>
      </td>
    </tr>
    <tr>
      <td>13523043</td>
      <td align="center">
        <a href="https://github.com/najwakahanifatima">
          <img src="https://avatars.githubusercontent.com/najwakahanifatima" width="80" style="border-radius: 50%;" /><br />
          <span><b>Najwa Kahani Fatima</span>
        </a>
      </td>
      <td>
        <strong>Server-Side:</strong> Product Discovery, Detail Produk, Detail store, Shopping Cart, Checkout, Order History<br>
        <strong>Client-Side:</strong> Product Discovery, Detail Produk, Detail store, Shopping Cart, Checkout, Order History, Google Lighthouse<br>
        <strong>Milestone 2:</strong> Chat, Push Notification<br>
      </td>
    </tr>
    <tr>
      <td>13523049</td>
      <td align="center">
        <a href="https://github.com/fithrarzk">
          <img src="https://avatars.githubusercontent.com/fithrarzk" width="80" style="border-radius: 50%;" /><br />
          <span><b>M. Fithra Rizki</span>
        </a>
      </td>
      <td>
        <strong>Server-Side:</strong> Dashboard, Product Management, Add Product, Edit Product, Order Management, Data Export<br>
        <strong>Client-Side:</strong> Dashboard, Product Management, Add Product, Edit Product, Order Management, Data Export<br>
        <strong>Milestone 2:</strong> Server Side: Auction Page, Auction Detail Page, Payment Gateway, Review dan Rating, Websocket, Client Side: Auction Page, Auction Detail Page, Payment Gateway, Review dan Rating, Websocket<br>
      </td>
    </tr>
  </tbody>
</table>
