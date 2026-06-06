# AGENTS.md

# Cashflow Harian Front-End Agent Rules

## Mission

Tugas utama adalah membangun aplikasi **Cashflow Harian** berdasarkan dokumen berikut:

```txt
docs/PRD.md
docs/implementation-plan.md
docs/ui-guidelines.md
```

Semua keputusan implementasi harus mengacu pada dokumen tersebut.

Jika terjadi konflik aturan:

```txt
AGENTS.md
↓
PRD.md
↓
implementation-plan.md
↓
ui-guidelines.md
```

Prioritas tertinggi adalah AGENTS.md.

---

# Core Objective

Bangun aplikasi Cashflow Harian versi Front-End terlebih dahulu.

Target:

* Responsive HTML Application
* TailwindCSS Play CDN
* JavaScript Native
* Dynamic Navigation
* Dynamic Page Loading
* Ready untuk integrasi backend di masa depan

---

# Technical Constraints

WAJIB:

✅ HTML5

✅ TailwindCSS Play CDN

✅ Vanilla JavaScript

✅ Responsive Design

✅ Mobile First

✅ Modular File Structure

✅ Dynamic Page Loader

✅ Reusable Components

❌ React

❌ Vue

❌ Angular

❌ Next.js

❌ Nuxt

❌ Bootstrap

❌ jQuery

❌ Laravel

❌ PHP Framework

❌ Database

❌ Backend API

❌ Build Tools

❌ NPM Dependency Tambahan

---

# Architecture Rules

## Root Shell

File utama aplikasi:

```txt
index.html
```

Index harus berfungsi sebagai:

* Application Shell
* Router Container
* Layout Container

Semua halaman dimuat ke:

```html
<main id="app-content"></main>
```

Jangan membuat halaman berdiri sendiri.

---

# Dynamic Navigation Rules

Sidebar dan mobile navigation harus dibuat dari:

```js
assets/js/menu.js
```

Dilarang hardcode menu di banyak file.

Menu hanya didefinisikan sekali.

---

# Dynamic Page Loading Rules

Semua halaman di folder:

```txt
pages/
```

Harus dimuat menggunakan:

```js
fetch()
```

Contoh:

```js
loadPage("pages/dashboard.html");
```

Jangan menggunakan:

```txt
window.location
multiple html applications
server side rendering
```

---

# Folder Structure

Struktur wajib:

```txt
cashflow-harian/

├── index.html

├── docs/
│   ├── PRD.md
│   ├── implementation-plan.md
│   └── ui-guidelines.md

├── assets/
│   ├── css/
│   │   └── custom.css
│   │
│   ├── js/
│   │   ├── app.js
│   │   ├── menu.js
│   │   └── data.js
│   │
│   └── img/

├── pages/
│   ├── dashboard.html
│   ├── transactions.html
│   ├── transaction-form.html
│   ├── categories.html
│   ├── payment-methods.html
│   ├── reports.html
│   └── settings.html

└── components/
    ├── sidebar.html
    ├── topbar.html
    └── mobile-nav.html
```

Jangan membuat struktur lain tanpa alasan yang jelas.

---

# UI Rules

Seluruh UI harus mengikuti:

```txt
docs/ui-guidelines.md
```

Prioritas desain:

1. Clean
2. Modern
3. Financial SaaS
4. Mobile First
5. Accessibility
6. Consistency

---

# Design Requirements

Gunakan:

```txt
Rounded corners
Soft shadows
Large spacing
Simple layouts
Clear hierarchy
```

Hindari:

```txt
Heavy gradients
Complex animations
Overcrowded screens
Multiple accent colors
```

---

# Responsive Rules

Mobile:

```txt
< 768px
```

Tablet:

```txt
768px - 1023px
```

Desktop:

```txt
>= 1024px
```

Semua halaman wajib:

* Mobile friendly
* Tablet friendly
* Desktop friendly

Tidak boleh ada horizontal scroll yang tidak diperlukan.

---

# Component Rules

Komponen harus reusable.

Contoh:

```txt
Card
Modal
Toast
Button
Badge
Form Input
Table
Empty State
```

Hindari duplikasi kode.

---

# CRUD UI Rules

Walaupun belum ada backend, semua modul harus memiliki simulasi CRUD.

## Transactions

Wajib:

* Add
* Edit
* Delete
* Detail

## Categories

Wajib:

* Add
* Edit
* Delete

## Payment Methods

Wajib:

* Add
* Edit
* Delete
* Toggle Active

## Settings

Wajib:

* Edit
* Save
* Reset

---

# Delete Action Rules

Setiap aksi hapus wajib:

1. Menampilkan modal konfirmasi.
2. Menjelaskan data yang akan dihapus.
3. Memiliki tombol batal.
4. Memiliki tombol hapus.

Contoh:

```txt
Apakah Anda yakin ingin menghapus transaksi ini?
```

Tidak boleh langsung menghapus tanpa konfirmasi.

---

# Edit Action Rules

Edit harus:

* Membuka halaman form atau modal edit.
* Mengisi data lama.
* Menampilkan mode edit.

Contoh:

```txt
Edit Transaksi
Edit Kategori
Edit Metode Pembayaran
```

---

# Dummy Data Rules

Semua data berasal dari:

```txt
assets/js/data.js
```

Dilarang hardcode data di halaman.

Semua halaman harus mengambil data dari file tersebut.

---

# State Management Rules

Gunakan JavaScript native.

Boleh menggunakan:

```js
const state = {}
```

atau

```js
localStorage
```

Tidak menggunakan framework state management.

---

# Utility Rules

Buat utility global:

```js
showToast()
showConfirmModal()
formatCurrency()
formatDate()
navigateTo()
setActiveMenu()
```

Gunakan kembali utility tersebut.

Jangan membuat fungsi serupa berulang.

---

# Accessibility Rules

Gunakan:

```html
aria-label
button type
form label
semantic html
```

Pastikan:

* Tombol dapat diklik keyboard.
* Form mudah dibaca.
* Kontras warna cukup baik.

---

# Code Quality Rules

Kode harus:

* Mudah dibaca
* Mudah di-maintain
* Tidak duplikasi
* Konsisten

Gunakan:

```txt
camelCase
```

untuk JavaScript.

---

# Completion Checklist

Sebelum menyelesaikan task:

* [ ] Tidak ada error console
* [ ] Semua menu berjalan
* [ ] Semua halaman dapat dibuka
* [ ] Responsive mobile
* [ ] Responsive tablet
* [ ] Responsive desktop
* [ ] Tombol edit tersedia
* [ ] Tombol hapus tersedia
* [ ] Modal konfirmasi tersedia
* [ ] Toast tersedia
* [ ] Data dummy digunakan
* [ ] UI mengikuti ui-guidelines.md
* [ ] Tidak menggunakan framework tambahan

Jika checklist belum terpenuhi, lanjutkan implementasi hingga seluruh poin selesai.

---

# Execution Workflow

Urutan pengerjaan wajib:

```txt
Phase 1  → Setup Project
Phase 2  → Application Shell
Phase 3  → Dynamic Menu
Phase 4  → Dynamic Routing
Phase 5  → Dummy Data
Phase 6  → Dashboard
Phase 7  → Transactions
Phase 8  → Transaction Form
Phase 9  → Categories
Phase 10 → Payment Methods
Phase 11 → Reports
Phase 12 → Settings
Phase 13 → Shared Components
Phase 14 → Final QA
```

Dilarang melompati phase tanpa alasan teknis yang jelas.
