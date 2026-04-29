// ============================================================
// SINAR JAYA - Database Helper (sql.js)
// Prompt 1: Persiapan dan Struktur Database
// ============================================================

const DB_NAME = "sinar_jaya_db";
const DB_VERSION = 1;

let db = null;
let SQL = null;

// ---- Inisialisasi sql.js ----
async function initSQL() {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src =
      "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.2/sql-wasm.js";
    script.onload = async () => {
      SQL = await initSqlJs({
        locateFile: (file) =>
          `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.2/${file}`,
      });
      resolve(SQL);
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

// ---- Load / Buat Database ----
async function loadDatabase() {
  const saved = localStorage.getItem(DB_NAME);
  if (saved) {
    const arr = new Uint8Array(JSON.parse(saved));
    db = new SQL.Database(arr);
  } else {
    db = new SQL.Database();
  }
  createTables();
  seedAdminUser();
  saveDatabase();
}

// ---- Simpan ke localStorage ----
function saveDatabase() {
  const data = db.export();
  localStorage.setItem(DB_NAME, JSON.stringify(Array.from(data)));
}

// ---- Buat Semua Tabel ----
function createTables() {
  db.run(`
    CREATE TABLE IF NOT EXISTS TOKO (
      id_toko INTEGER PRIMARY KEY AUTOINCREMENT,
      nama_toko TEXT DEFAULT 'Sinar Jaya',
      alamat TEXT,
      telepon TEXT,
      slogan TEXT,
      logo TEXT,
      tiktok TEXT,
      instagram TEXT,
      facebook TEXT,
      web TEXT,
      telegram_token TEXT,
      telegram_chat_id TEXT
    );

    CREATE TABLE IF NOT EXISTS USER (
      id_user INTEGER PRIMARY KEY AUTOINCREMENT,
      nama_user TEXT,
      username TEXT UNIQUE,
      password TEXT,
      role TEXT
    );

    CREATE TABLE IF NOT EXISTS BARANG (
      id_barang INTEGER PRIMARY KEY AUTOINCREMENT,
      kode_barcode TEXT,
      nama_barang TEXT,
      harga_beli INTEGER DEFAULT 0,
      harga_jual INTEGER DEFAULT 0,
      stok INTEGER DEFAULT 0,
      foto TEXT,
      kategori TEXT
    );

    CREATE TABLE IF NOT EXISTS TRANSAKSI (
      id_transaksi INTEGER PRIMARY KEY AUTOINCREMENT,
      nomor_transaksi TEXT,
      id_toko INTEGER DEFAULT 1,
      id_kasir INTEGER,
      tgl_transaksi TEXT,
      total_harga INTEGER,
      bayar INTEGER,
      kembalian INTEGER,
      status TEXT DEFAULT 'SUKSES',
      FOREIGN KEY (id_toko) REFERENCES TOKO(id_toko),
      FOREIGN KEY (id_kasir) REFERENCES USER(id_user)
    );

    CREATE TABLE IF NOT EXISTS DETAIL_TRANSAKSI (
      id_detail INTEGER PRIMARY KEY AUTOINCREMENT,
      id_transaksi INTEGER,
      id_barang INTEGER,
      jumlah INTEGER,
      harga_at_time INTEGER,
      subtotal INTEGER,
      FOREIGN KEY (id_transaksi) REFERENCES TRANSAKSI(id_transaksi),
      FOREIGN KEY (id_barang) REFERENCES BARANG(id_barang)
    );
  `);

  // Seed data toko jika belum ada
  const tokoCount = dbGet("SELECT COUNT(*) as c FROM TOKO");
  if (tokoCount.c === 0) {
    db.run(
      `INSERT INTO TOKO (nama_toko, slogan) VALUES ('Sinar Jaya', 'Melayani Dengan Sepenuh Hati')`
    );
  }
}

// ---- Seed Admin User ----
function seedAdminUser() {
  const exists = dbGet(
    `SELECT COUNT(*) as c FROM USER WHERE username = 'admin'`
  );
  if (exists.c === 0) {
    db.run(
      `INSERT INTO USER (nama_user, username, password, role) VALUES ('Administrator', 'admin', 'admin123', 'admin')`
    );
  }
}

// ============================================================
// HELPER QUERY
// ============================================================

// Ambil satu baris
function dbGet(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row;
  }
  stmt.free();
  return null;
}

// Ambil banyak baris
function dbAll(sql, params = []) {
  const results = [];
  const stmt = db.prepare(sql);
  stmt.bind(params);
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

// Jalankan query (insert/update/delete)
function dbRun(sql, params = []) {
  db.run(sql, params);
  saveDatabase();
  return db.exec("SELECT last_insert_rowid() as id")[0]?.values[0][0] ?? null;
}

// ============================================================
// USER
// ============================================================
const UserDB = {
  login(username, password) {
    return dbGet(
      `SELECT * FROM USER WHERE username = ? AND password = ?`,
      [username, password]
    );
  },
  getAll() {
    return dbAll(`SELECT * FROM USER ORDER BY id_user DESC`);
  },
  getById(id) {
    return dbGet(`SELECT * FROM USER WHERE id_user = ?`, [id]);
  },
  insert({ nama_user, username, password, role }) {
    return dbRun(
      `INSERT INTO USER (nama_user, username, password, role) VALUES (?, ?, ?, ?)`,
      [nama_user, username, password, role]
    );
  },
  update({ id_user, nama_user, username, password, role }) {
    return dbRun(
      `UPDATE USER SET nama_user=?, username=?, password=?, role=? WHERE id_user=?`,
      [nama_user, username, password, role, id_user]
    );
  },
  delete(id) {
    return dbRun(`DELETE FROM USER WHERE id_user = ?`, [id]);
  },
};

// ============================================================
// BARANG
// ============================================================
const BarangDB = {
  getAll(search = "", kategori = "") {
    let sql = `SELECT * FROM BARANG WHERE 1=1`;
    const params = [];
    if (search) {
      sql += ` AND (nama_barang LIKE ? OR kode_barcode LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }
    if (kategori) {
      sql += ` AND kategori = ?`;
      params.push(kategori);
    }
    sql += ` ORDER BY nama_barang ASC`;
    return dbAll(sql, params);
  },
  getById(id) {
    return dbGet(`SELECT * FROM BARANG WHERE id_barang = ?`, [id]);
  },
  getTotalJenisStok() {
    return dbGet(
      `SELECT COUNT(*) as total_jenis, SUM(stok) as total_stok FROM BARANG`
    );
  },
  insert({ kode_barcode, nama_barang, harga_beli, harga_jual, stok, foto, kategori }) {
    return dbRun(
      `INSERT INTO BARANG (kode_barcode, nama_barang, harga_beli, harga_jual, stok, foto, kategori)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [kode_barcode, nama_barang, harga_beli, harga_jual, stok, foto, kategori]
    );
  },
  update({ id_barang, kode_barcode, nama_barang, harga_beli, harga_jual, stok, foto, kategori }) {
    return dbRun(
      `UPDATE BARANG SET kode_barcode=?, nama_barang=?, harga_beli=?, harga_jual=?, stok=?, foto=?, kategori=?
       WHERE id_barang=?`,
      [kode_barcode, nama_barang, harga_beli, harga_jual, stok, foto, kategori, id_barang]
    );
  },
  updateStok(id, jumlah) {
    return dbRun(
      `UPDATE BARANG SET stok = stok - ? WHERE id_barang = ?`,
      [jumlah, id]
    );
  },
  kembalikanStok(id, jumlah) {
    return dbRun(
      `UPDATE BARANG SET stok = stok + ? WHERE id_barang = ?`,
      [jumlah, id]
    );
  },
  delete(id) {
    return dbRun(`DELETE FROM BARANG WHERE id_barang = ?`, [id]);
  },
};

// ============================================================
// TRANSAKSI
// ============================================================
const TransaksiDB = {
  generateNomor() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `TRX${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  },
  insert({ id_kasir, total_harga, bayar, kembalian }) {
    const nomor = TransaksiDB.generateNomor();
    const tgl = new Date().toISOString();
    return dbRun(
      `INSERT INTO TRANSAKSI (nomor_transaksi, id_toko, id_kasir, tgl_transaksi, total_harga, bayar, kembalian, status)
       VALUES (?, 1, ?, ?, ?, ?, ?, 'SUKSES')`,
      [nomor, id_kasir, tgl, total_harga, bayar, kembalian]
    );
  },
  getAll(filter = {}) {
    let sql = `
      SELECT t.*, u.nama_user as nama_kasir
      FROM TRANSAKSI t
      LEFT JOIN USER u ON t.id_kasir = u.id_user
      WHERE 1=1
    `;
    const params = [];
    if (filter.tanggal_mulai) {
      sql += ` AND DATE(t.tgl_transaksi) >= ?`;
      params.push(filter.tanggal_mulai);
    }
    if (filter.tanggal_akhir) {
      sql += ` AND DATE(t.tgl_transaksi) <= ?`;
      params.push(filter.tanggal_akhir);
    }
    if (filter.status) {
      sql += ` AND t.status = ?`;
      params.push(filter.status);
    }
    sql += ` ORDER BY t.id_transaksi DESC`;
    return dbAll(sql, params);
  },
  getById(id) {
    return dbGet(
      `SELECT t.*, u.nama_user as nama_kasir FROM TRANSAKSI t
       LEFT JOIN USER u ON t.id_kasir = u.id_user
       WHERE t.id_transaksi = ?`,
      [id]
    );
  },
  batalkan(id) {
    // Kembalikan stok dulu
    const details = DetailTransaksiDB.getByTransaksi(id);
    details.forEach((d) => BarangDB.kembalikanStok(d.id_barang, d.jumlah));
    return dbRun(
      `UPDATE TRANSAKSI SET status = 'BATAL' WHERE id_transaksi = ?`,
      [id]
    );
  },
};

// ============================================================
// DETAIL TRANSAKSI
// ============================================================
const DetailTransaksiDB = {
  insert({ id_transaksi, id_barang, jumlah, harga_at_time, subtotal }) {
    return dbRun(
      `INSERT INTO DETAIL_TRANSAKSI (id_transaksi, id_barang, jumlah, harga_at_time, subtotal)
       VALUES (?, ?, ?, ?, ?)`,
      [id_transaksi, id_barang, jumlah, harga_at_time, subtotal]
    );
  },
  getByTransaksi(id_transaksi) {
    return dbAll(
      `SELECT dt.*, b.nama_barang, b.kategori FROM DETAIL_TRANSAKSI dt
       LEFT JOIN BARANG b ON dt.id_barang = b.id_barang
       WHERE dt.id_transaksi = ?`,
      [id_transaksi]
    );
  },
};

// ============================================================
// TOKO
// ============================================================
const TokoDB = {
  get() {
    return dbGet(`SELECT * FROM TOKO WHERE id_toko = 1`);
  },
  update(data) {
    const { nama_toko, alamat, telepon, slogan, logo, tiktok, instagram, facebook, web, telegram_token, telegram_chat_id } = data;
    return dbRun(
      `UPDATE TOKO SET nama_toko=?, alamat=?, telepon=?, slogan=?, logo=?, tiktok=?, instagram=?, facebook=?, web=?, telegram_token=?, telegram_chat_id=?
       WHERE id_toko = 1`,
      [nama_toko, alamat, telepon, slogan, logo, tiktok, instagram, facebook, web, telegram_token, telegram_chat_id]
    );
  },
};

// ============================================================
// LAPORAN
// ============================================================
const LaporanDB = {
  getSummary(tanggal_mulai, tanggal_akhir) {
    return dbGet(
      `SELECT
        COUNT(*) as total_transaksi,
        COALESCE(SUM(total_harga), 0) as total_omset,
        COALESCE(SUM(total_harga) - (
          SELECT COALESCE(SUM(dt.jumlah * b.harga_beli), 0)
          FROM DETAIL_TRANSAKSI dt
          JOIN BARANG b ON dt.id_barang = b.id_barang
          JOIN TRANSAKSI t2 ON dt.id_transaksi = t2.id_transaksi
          WHERE t2.status = 'SUKSES'
          AND DATE(t2.tgl_transaksi) BETWEEN ? AND ?
        ), 0) as total_profit
      FROM TRANSAKSI
      WHERE status = 'SUKSES'
      AND DATE(tgl_transaksi) BETWEEN ? AND ?`,
      [tanggal_mulai, tanggal_akhir, tanggal_mulai, tanggal_akhir]
    );
  },
  getModalTotal(tanggal_mulai, tanggal_akhir) {
    return dbGet(
      `SELECT COALESCE(SUM(dt.jumlah * b.harga_beli), 0) as total_modal
       FROM DETAIL_TRANSAKSI dt
       JOIN BARANG b ON dt.id_barang = b.id_barang
       JOIN TRANSAKSI t ON dt.id_transaksi = t.id_transaksi
       WHERE t.status = 'SUKSES'
       AND DATE(t.tgl_transaksi) BETWEEN ? AND ?`,
      [tanggal_mulai, tanggal_akhir]
    );
  },
  getPerKategori(tanggal_mulai, tanggal_akhir) {
    return dbAll(
      `SELECT b.kategori, SUM(dt.subtotal) as total, SUM(dt.jumlah) as jumlah
       FROM DETAIL_TRANSAKSI dt
       JOIN BARANG b ON dt.id_barang = b.id_barang
       JOIN TRANSAKSI t ON dt.id_transaksi = t.id_transaksi
       WHERE t.status = 'SUKSES'
       AND DATE(t.tgl_transaksi) BETWEEN ? AND ?
       GROUP BY b.kategori
       ORDER BY total DESC`,
      [tanggal_mulai, tanggal_akhir]
    );
  },
  getBarangLaris(tanggal_mulai, tanggal_akhir, limit = 5) {
    return dbAll(
      `SELECT b.nama_barang, b.kategori, SUM(dt.jumlah) as total_terjual, SUM(dt.subtotal) as total_omset
       FROM DETAIL_TRANSAKSI dt
       JOIN BARANG b ON dt.id_barang = b.id_barang
       JOIN TRANSAKSI t ON dt.id_transaksi = t.id_transaksi
       WHERE t.status = 'SUKSES'
       AND DATE(t.tgl_transaksi) BETWEEN ? AND ?
       GROUP BY dt.id_barang
       ORDER BY total_terjual DESC
       LIMIT ?`,
      [tanggal_mulai, tanggal_akhir, limit]
    );
  },
};

// ============================================================
// SESSION
// ============================================================
const Session = {
  set(user) {
    localStorage.setItem("sj_session", JSON.stringify(user));
  },
  get() {
    const s = localStorage.getItem("sj_session");
    return s ? JSON.parse(s) : null;
  },
  clear() {
    localStorage.removeItem("sj_session");
  },
  isLoggedIn() {
    return !!Session.get();
  },
};

// ============================================================
// INIT - Dipanggil saat app pertama kali load
// ============================================================
async function initDatabase() {
  await initSQL();
  await loadDatabase();
  console.log("✅ Database Sinar Jaya siap digunakan.");
}
