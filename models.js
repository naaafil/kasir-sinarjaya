// ============================================================
// SINAR JAYA - Model Data
// Prompt 2: Model dari semua tabel
// ============================================================

// ============================================================
// MODEL TOKO
// ============================================================
class TokoModel {
  constructor(data = {}) {
    this.id_toko = data.id_toko || null;
    this.nama_toko = data.nama_toko || "Sinar Jaya";
    this.alamat = data.alamat || "";
    this.telepon = data.telepon || "";
    this.slogan = data.slogan || "";
    this.logo = data.logo || null; // base64 string
    this.tiktok = data.tiktok || "";
    this.instagram = data.instagram || "";
    this.facebook = data.facebook || "";
    this.web = data.web || "";
    this.telegram_token = data.telegram_token || "";
    this.telegram_chat_id = data.telegram_chat_id || "";
  }

  // Validasi field wajib
  validate() {
    const errors = [];
    if (!this.nama_toko || this.nama_toko.trim() === "") {
      errors.push("Nama toko tidak boleh kosong.");
    }
    return errors;
  }

  // Konversi ke objek plain untuk disimpan ke DB
  toJSON() {
    return {
      id_toko: this.id_toko,
      nama_toko: this.nama_toko.trim(),
      alamat: this.alamat.trim(),
      telepon: this.telepon.trim(),
      slogan: this.slogan.trim(),
      logo: this.logo,
      tiktok: this.tiktok.trim(),
      instagram: this.instagram.trim(),
      facebook: this.facebook.trim(),
      web: this.web.trim(),
      telegram_token: this.telegram_token.trim(),
      telegram_chat_id: this.telegram_chat_id.trim(),
    };
  }

  // Buat instance dari row database
  static fromDB(row) {
    return new TokoModel(row);
  }
}

// ============================================================
// MODEL USER
// ============================================================
class UserModel {
  static ROLES = {
    ADMIN: "admin",
    KASIR: "kasir",
  };

  constructor(data = {}) {
    this.id_user = data.id_user || null;
    this.nama_user = data.nama_user || "";
    this.username = data.username || "";
    this.password = data.password || "";
    this.role = data.role || UserModel.ROLES.KASIR;
  }

  validate() {
    const errors = [];
    if (!this.nama_user || this.nama_user.trim() === "") {
      errors.push("Nama pengguna tidak boleh kosong.");
    }
    if (!this.username || this.username.trim() === "") {
      errors.push("Username tidak boleh kosong.");
    }
    if (this.username && !/^[a-zA-Z0-9_]+$/.test(this.username)) {
      errors.push("Username hanya boleh huruf, angka, dan underscore.");
    }
    if (!this.password || this.password.length < 5) {
      errors.push("Password minimal 5 karakter.");
    }
    if (!Object.values(UserModel.ROLES).includes(this.role)) {
      errors.push("Role tidak valid. Pilih admin atau kasir.");
    }
    return errors;
  }

  isAdmin() {
    return this.role === UserModel.ROLES.ADMIN;
  }

  toJSON() {
    return {
      id_user: this.id_user,
      nama_user: this.nama_user.trim(),
      username: this.username.trim().toLowerCase(),
      password: this.password,
      role: this.role,
    };
  }

  // Hilangkan password sebelum disimpan di session
  toSession() {
    return {
      id_user: this.id_user,
      nama_user: this.nama_user,
      username: this.username,
      role: this.role,
    };
  }

  static fromDB(row) {
    return new UserModel(row);
  }
}

// ============================================================
// MODEL BARANG
// ============================================================
class BarangModel {
  static KATEGORI = ["Print", "Fotokopi", "BRI", "Jajan", "Lainnya"];

  constructor(data = {}) {
    this.id_barang = data.id_barang || null;
    this.kode_barcode = data.kode_barcode || "";
    this.nama_barang = data.nama_barang || "";
    this.harga_beli = Number(data.harga_beli) || 0;
    this.harga_jual = Number(data.harga_jual) || 0;
    this.stok = Number(data.stok) || 0;
    this.foto = data.foto || null; // base64 string
    this.kategori = data.kategori || "Lainnya";
  }

  validate() {
    const errors = [];
    if (!this.nama_barang || this.nama_barang.trim() === "") {
      errors.push("Nama barang tidak boleh kosong.");
    }
    if (this.harga_jual <= 0) {
      errors.push("Harga jual harus lebih dari 0.");
    }
    if (this.harga_beli < 0) {
      errors.push("Harga beli tidak boleh negatif.");
    }
    if (this.stok < 0) {
      errors.push("Stok tidak boleh negatif.");
    }
    if (!BarangModel.KATEGORI.includes(this.kategori)) {
      errors.push("Kategori tidak valid.");
    }
    return errors;
  }

  // Hitung profit per item
  get profit() {
    return this.harga_jual - this.harga_beli;
  }

  // Cek apakah stok habis
  get stokHabis() {
    return this.stok <= 0;
  }

  // Format harga untuk ditampilkan
  get hargaJualFormatted() {
    return formatRupiah(this.harga_jual);
  }

  get hargaBeliFormatted() {
    return formatRupiah(this.harga_beli);
  }

  toJSON() {
    return {
      id_barang: this.id_barang,
      kode_barcode: this.kode_barcode.trim(),
      nama_barang: this.nama_barang.trim(),
      harga_beli: this.harga_beli,
      harga_jual: this.harga_jual,
      stok: this.stok,
      foto: this.foto,
      kategori: this.kategori,
    };
  }

  static fromDB(row) {
    return new BarangModel(row);
  }
}

// ============================================================
// MODEL TRANSAKSI
// ============================================================
class TransaksiModel {
  static STATUS = {
    SUKSES: "SUKSES",
    BATAL: "BATAL",
  };

  constructor(data = {}) {
    this.id_transaksi = data.id_transaksi || null;
    this.nomor_transaksi = data.nomor_transaksi || "";
    this.id_toko = data.id_toko || 1;
    this.id_kasir = data.id_kasir || null;
    this.nama_kasir = data.nama_kasir || "";
    this.tgl_transaksi = data.tgl_transaksi || new Date().toISOString();
    this.total_harga = Number(data.total_harga) || 0;
    this.bayar = Number(data.bayar) || 0;
    this.kembalian = Number(data.kembalian) || 0;
    this.status = data.status || TransaksiModel.STATUS.SUKSES;
    this.detail = data.detail || []; // array DetailTransaksiModel
  }

  get isSukses() {
    return this.status === TransaksiModel.STATUS.SUKSES;
  }

  get isBatal() {
    return this.status === TransaksiModel.STATUS.BATAL;
  }

  get totalHargaFormatted() {
    return formatRupiah(this.total_harga);
  }

  get bayarFormatted() {
    return formatRupiah(this.bayar);
  }

  get kembalianFormatted() {
    return formatRupiah(this.kembalian);
  }

  get tanggalFormatted() {
    return formatTanggal(this.tgl_transaksi);
  }

  validate() {
    const errors = [];
    if (!this.id_kasir) errors.push("Kasir belum dipilih.");
    if (this.total_harga <= 0) errors.push("Total harga tidak valid.");
    if (this.bayar < this.total_harga) errors.push("Jumlah bayar kurang.");
    return errors;
  }

  toJSON() {
    return {
      id_transaksi: this.id_transaksi,
      nomor_transaksi: this.nomor_transaksi,
      id_toko: this.id_toko,
      id_kasir: this.id_kasir,
      tgl_transaksi: this.tgl_transaksi,
      total_harga: this.total_harga,
      bayar: this.bayar,
      kembalian: this.kembalian,
      status: this.status,
    };
  }

  static fromDB(row) {
    return new TransaksiModel(row);
  }
}

// ============================================================
// MODEL DETAIL TRANSAKSI
// ============================================================
class DetailTransaksiModel {
  constructor(data = {}) {
    this.id_detail = data.id_detail || null;
    this.id_transaksi = data.id_transaksi || null;
    this.id_barang = data.id_barang || null;
    this.nama_barang = data.nama_barang || "";
    this.kategori = data.kategori || "";
    this.jumlah = Number(data.jumlah) || 1;
    this.harga_at_time = Number(data.harga_at_time) || 0;
    this.subtotal = Number(data.subtotal) || 0;
  }

  get subtotalFormatted() {
    return formatRupiah(this.subtotal);
  }

  get hargaFormatted() {
    return formatRupiah(this.harga_at_time);
  }

  // Hitung ulang subtotal
  hitungSubtotal() {
    this.subtotal = this.jumlah * this.harga_at_time;
    return this.subtotal;
  }

  toJSON() {
    return {
      id_detail: this.id_detail,
      id_transaksi: this.id_transaksi,
      id_barang: this.id_barang,
      jumlah: this.jumlah,
      harga_at_time: this.harga_at_time,
      subtotal: this.subtotal,
    };
  }

  static fromDB(row) {
    return new DetailTransaksiModel(row);
  }
}

// ============================================================
// MODEL KERANJANG (tidak disimpan ke DB, hanya sementara)
// ============================================================
class KeranjangModel {
  constructor() {
    this.items = []; // array { barang: BarangModel, jumlah: number }
  }

  // Tambah barang atau tambah jumlah jika sudah ada
  tambah(barang) {
    const existing = this.items.find((i) => i.barang.id_barang === barang.id_barang);
    if (existing) {
      if (existing.jumlah < barang.stok) {
        existing.jumlah++;
      }
    } else {
      if (barang.stok > 0) {
        this.items.push({ barang, jumlah: 1 });
      }
    }
  }

  // Kurangi jumlah atau hapus jika jumlah = 0
  kurangi(id_barang) {
    const idx = this.items.findIndex((i) => i.barang.id_barang === id_barang);
    if (idx !== -1) {
      this.items[idx].jumlah--;
      if (this.items[idx].jumlah <= 0) {
        this.items.splice(idx, 1);
      }
    }
  }

  hapus(id_barang) {
    this.items = this.items.filter((i) => i.barang.id_barang !== id_barang);
  }

  kosongkan() {
    this.items = [];
  }

  get totalItem() {
    return this.items.reduce((sum, i) => sum + i.jumlah, 0);
  }

  get totalHarga() {
    return this.items.reduce((sum, i) => sum + i.barang.harga_jual * i.jumlah, 0);
  }

  get totalHargaFormatted() {
    return formatRupiah(this.totalHarga);
  }

  get isEmpty() {
    return this.items.length === 0;
  }

  // Konversi ke array detail transaksi
  toDetailList(id_transaksi) {
    return this.items.map((i) => ({
      id_transaksi,
      id_barang: i.barang.id_barang,
      jumlah: i.jumlah,
      harga_at_time: i.barang.harga_jual,
      subtotal: i.barang.harga_jual * i.jumlah,
    }));
  }
}

// ============================================================
// MODEL LAPORAN
// ============================================================
class LaporanModel {
  constructor(data = {}) {
    this.total_transaksi = Number(data.total_transaksi) || 0;
    this.total_omset = Number(data.total_omset) || 0;
    this.total_modal = Number(data.total_modal) || 0;
    this.total_profit = Number(data.total_profit) || 0;
    this.per_kategori = data.per_kategori || [];
    this.barang_laris = data.barang_laris || [];
  }

  get totalOmsetFormatted() {
    return formatRupiah(this.total_omset);
  }

  get totalModalFormatted() {
    return formatRupiah(this.total_modal);
  }

  get totalProfitFormatted() {
    return formatRupiah(this.total_profit);
  }
}

// ============================================================
// UTILITY FUNCTIONS
// ============================================================

// Format angka ke Rupiah
function formatRupiah(angka) {
  if (isNaN(angka) || angka === null) return "Rp 0";
  return "Rp " + Number(angka).toLocaleString("id-ID");
}

// Format tanggal ke string Indonesia
function formatTanggal(isoString) {
  if (!isoString) return "-";
  const d = new Date(isoString);
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Format tanggal singkat (untuk input date)
function formatTanggalInput(isoString) {
  if (!isoString) return "";
  return new Date(isoString).toISOString().split("T")[0];
}

// Hari ini dalam format YYYY-MM-DD
function hariIni() {
  return new Date().toISOString().split("T")[0];
}

// Awal bulan ini
function awalBulanIni() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

// Konversi file gambar ke base64
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
