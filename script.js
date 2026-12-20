"use strict";

const HISTORY_KEY = "cekmatic_riwayat_v1";
const MAX_HISTORY = 5;

/* ===== Utility ===== */
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text ?? "");
  return div.innerHTML;
}

function formatDesimal(val, digits = 2) {
  return val.toFixed(digits).replace(".", ",");
}

function formatPersen(val) {
  return `${val.toFixed(2).replace(".", ",")}%`;
}

function formatSkor(val) {
  if (val === 0) return "0";
  if (val < 1e-6) return val.toExponential(4).replace(".", ",");
  return val.toFixed(7).replace(".", ",");
}

function formatWaktuSekarang() {
  return new Date().toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/* ===== State ===== */
const selectedSet = new Set();
let activeCategory = "semua";
let searchQuery = "";
let lastResult = null;

/* ===== DOM Elements ===== */
const views = document.querySelectorAll(".view");
const navButtons = document.querySelectorAll(".nav-btn");
const filterPills = document.querySelectorAll(".pill");
const searchInput = document.getElementById("search-gejala");
const symptomListEl = document.getElementById("symptom-list");
const symptomEmptyEl = document.getElementById("symptom-empty");
const validationMsgEl = document.getElementById("validation-msg");
const safetyAlertEl = document.getElementById("safety-alert");
const stickyBarEl = document.getElementById("sticky-bar");
const stickyCountEl = document.getElementById("sticky-count");

const inputMotorEl = document.getElementById("input-motor");
const inputTahunEl = document.getElementById("input-tahun");
const inputKmEl = document.getElementById("input-km");

const historyCardEl = document.getElementById("history-card");
const historyListEl = document.getElementById("history-list");
const btnClearHistory = document.getElementById("btn-clear-history");

const hasilEmptyEl = document.getElementById("hasil-empty");
const hasilContentEl = document.getElementById("hasil-content");
const motorSummaryRowEl = document.getElementById("motor-summary-row");
const selectedChipsEl = document.getElementById("selected-chips");
const winnerCardEl = document.getElementById("winner-card");
const rankingListEl = document.getElementById("ranking-list");
const printTimestampEl = document.getElementById("print-timestamp");
const resultMetaTextEl = document.getElementById("result-meta-text");
const copyToastEl = document.getElementById("copy-toast");

/* ===== Navigasi ===== */
function showView(viewName) {
  views.forEach((sec) => {
    const isTarget = sec.id === `view-${viewName}`;
    sec.hidden = !isTarget;
    sec.classList.toggle("active", isTarget);
  });

  navButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });

  updateStickyBar();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

navButtons.forEach((btn) => {
  btn.addEventListener("click", () => showView(btn.dataset.view));
});

document.querySelectorAll("[data-go]").forEach((btn) => {
  btn.addEventListener("click", () => showView(btn.dataset.go));
});

document.querySelectorAll("[data-jump-cat]").forEach((btn) => {
  btn.addEventListener("click", () => {
    activeCategory = btn.dataset.jumpCat;
    searchQuery = "";
    searchInput.value = "";
    syncFilterPills();
    renderGejala();
    showView("diagnosa");
  });
});

/* ===== Filter & Render Gejala ===== */
function syncFilterPills() {
  filterPills.forEach((pill) => {
    pill.classList.toggle("active", pill.dataset.cat === activeCategory);
  });
}

function renderGejala() {
  const q = searchQuery.trim().toLowerCase();

  const filtered = DATA_SISTEM.gejala.filter((g) => {
    const matchCat =
      activeCategory === "semua" || g.kategori === activeCategory;
    const matchQuery =
      q === "" ||
      g.nama.toLowerCase().includes(q) ||
      g.ket.toLowerCase().includes(q) ||
      DATA_SISTEM.kategori[g.kategori].toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  if (filtered.length === 0) {
    symptomListEl.innerHTML = "";
    symptomEmptyEl.hidden = false;
    return;
  }

  symptomEmptyEl.hidden = true;
  symptomListEl.innerHTML = filtered
    .map((g) => {
      const isChecked = selectedSet.has(g.kode);
      const labelCat = DATA_SISTEM.kategori[g.kategori] || g.kategori;
      const catClass = g.kritis ? "cat-tag cat-rem" : "cat-tag";
      return `
        <label class="symptom-card ${isChecked ? "selected" : ""}" for="chk-${escapeHtml(g.kode)}">
          <input
            type="checkbox"
            id="chk-${escapeHtml(g.kode)}"
            value="${escapeHtml(g.kode)}"
            ${isChecked ? "checked" : ""}
          />
          <div>
            <div class="symptom-meta">
              <span class="${catClass}">${escapeHtml(labelCat)}</span>
            </div>
            <span class="symptom-name">${escapeHtml(g.nama)}</span>
            <span class="symptom-desc">${escapeHtml(g.ket)}</span>
          </div>
        </label>`;
    })
    .join("");
}

function updateStickyBar() {
  const diagnosaAktif = !document.getElementById("view-diagnosa").hidden;
  const count = selectedSet.size;
  stickyCountEl.textContent = String(count);
  stickyBarEl.hidden = !(diagnosaAktif && count > 0);
}

function updateSafetyNotice() {
  const mapGejala = new Map(DATA_SISTEM.gejala.map((g) => [g.kode, g]));
  let hasCritical = false;
  for (const kode of selectedSet) {
    const g = mapGejala.get(kode);
    if (g && g.kritis) {
      hasCritical = true;
      break;
    }
  }
  safetyAlertEl.hidden = !hasCritical;
}

symptomListEl.addEventListener("change", (e) => {
  const target = e.target;
  if (!(target instanceof HTMLInputElement) || target.type !== "checkbox")
    return;

  if (target.checked) {
    selectedSet.add(target.value);
  } else {
    selectedSet.delete(target.value);
  }

  const card = target.closest(".symptom-card");
  if (card) card.classList.toggle("selected", target.checked);

  if (selectedSet.size > 0) validationMsgEl.hidden = true;
  updateSafetyNotice();
  updateStickyBar();
});

filterPills.forEach((pill) => {
  pill.addEventListener("click", () => {
    activeCategory = pill.dataset.cat;
    syncFilterPills();
    renderGejala();
  });
});

searchInput.addEventListener("input", () => {
  searchQuery = searchInput.value;
  renderGejala();
});

function resetPilihan() {
  selectedSet.clear();
  validationMsgEl.hidden = true;
  updateSafetyNotice();
  updateStickyBar();
  renderGejala();
}

document.getElementById("btn-reset").addEventListener("click", resetPilihan);
document
  .getElementById("btn-reset-sticky")
  .addEventListener("click", resetPilihan);

/* ===== Perhitungan Teorema Bayes ===== */
function hitungBayes(selectedCodes) {
  const hasil = DATA_SISTEM.kerusakan.map((k) => {
    const detailLikelihood = selectedCodes.map((kode) => ({
      kode,
      nilai: k.likelihood[kode],
    }));

    let skor = k.prior;
    for (const item of detailLikelihood) {
      skor *= item.nilai;
    }

    return {
      kode: k.kode,
      nama: k.nama,
      prior: k.prior,
      urgensi: k.urgensi,
      badgeClass: k.badgeClass,
      biaya: k.biaya,
      biayaKet: k.biayaKet,
      solusi: k.solusi,
      pencegahan: k.pencegahan,
      detailLikelihood,
      skor,
      persen: 0,
    };
  });

  const totalSkor = hasil.reduce((sum, item) => sum + item.skor, 0);
  for (const item of hasil) {
    item.persen = totalSkor > 0 ? (item.skor / totalSkor) * 100 : 0;
  }

  hasil.sort((a, b) => b.persen - a.persen);

  return {
    selectedCodes,
    totalSkor,
    ranking: hasil,
    waktu: formatWaktuSekarang(),
    motor: {
      tipe: inputMotorEl.value.trim(),
      tahun: inputTahunEl.value.trim(),
      km: inputKmEl.value.trim(),
    },
  };
}

/* ===== Riwayat Lokal (Tanpa Database) ===== */
function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveHistory(result) {
  try {
    const list = loadHistory();
    const top = result.ranking[0];
    const entry = {
      waktu: result.waktu,
      motor: result.motor.tipe || "Motor Matic",
      jumlahGejala: result.selectedCodes.length,
      hasilUtama: top.nama,
      persen: formatPersen(top.persen),
      urgensi: top.urgensi,
      badgeClass: top.badgeClass,
    };
    list.unshift(entry);
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify(list.slice(0, MAX_HISTORY)),
    );
  } catch {
    /* Abaikan jika browser membatasi localStorage */
  }
}

function renderHistory() {
  const list = loadHistory();
  if (list.length === 0) {
    historyCardEl.hidden = true;
    return;
  }

  historyCardEl.hidden = false;
  historyListEl.innerHTML = list
    .map(
      (item) => `
      <div class="history-row">
        <div>
          <strong>${escapeHtml(item.hasilUtama)}</strong> (${escapeHtml(item.persen)})
          &mdash; ${escapeHtml(item.motor)} &bull; ${item.jumlahGejala} gejala
          <div class="history-date">${escapeHtml(item.waktu)}</div>
        </div>
        <span class="badge ${escapeHtml(item.badgeClass)}">${escapeHtml(item.urgensi)}</span>
      </div>`,
    )
    .join("");
}

btnClearHistory.addEventListener("click", () => {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    /* noop */
  }
  renderHistory();
});

/* ===== Render Hasil Diagnosa ===== */
function renderHasil(result) {
  hasilEmptyEl.hidden = true;
  hasilContentEl.hidden = false;
  copyToastEl.hidden = true;

  printTimestampEl.textContent = `Tanggal pengecekan: ${result.waktu}`;
  resultMetaTextEl.textContent = `Dihitung dari ${result.selectedCodes.length} gejala pada ${result.waktu}.`;

  // Info Motor Opsional
  const infoParts = [];
  if (result.motor.tipe)
    infoParts.push(`<strong>Motor:</strong> ${escapeHtml(result.motor.tipe)}`);
  if (result.motor.tahun)
    infoParts.push(`<strong>Tahun:</strong> ${escapeHtml(result.motor.tahun)}`);
  if (result.motor.km)
    infoParts.push(
      `<strong>Odometer:</strong> ${escapeHtml(result.motor.km)} km`,
    );

  if (infoParts.length > 0) {
    motorSummaryRowEl.innerHTML = infoParts.join(" &nbsp;&bull;&nbsp; ");
    motorSummaryRowEl.hidden = false;
  } else {
    motorSummaryRowEl.hidden = true;
  }

  // Daftar Gejala Terpilih
  const mapGejala = new Map(DATA_SISTEM.gejala.map((g) => [g.kode, g.nama]));
  selectedChipsEl.innerHTML = result.selectedCodes
    .map(
      (kode) =>
        `<span class="chip">${escapeHtml(mapGejala.get(kode) || kode)}</span>`,
    )
    .join("");

  // Kartu Dugaan Utama
  const top = result.ranking[0];
  winnerCardEl.innerHTML = `
    <div class="winner-top">
      <div>
        <div class="winner-badges">
          <span class="winner-eyebrow">Dugaan Penyebab Utama</span>
          <span class="badge ${escapeHtml(top.badgeClass)}">${escapeHtml(top.urgensi)}</span>
        </div>
        <h3 class="winner-title">${escapeHtml(top.nama)}</h3>
      </div>
      <div class="winner-pct-box">
        <div class="winner-pct">${formatPersen(top.persen)}</div>
        <div class="winner-pct-sub">Tingkat probabilitas</div>
      </div>
    </div>
    <div class="winner-details-grid">
      <div class="detail-box">
        <h4>Langkah Penanganan Awal</h4>
        <p>${escapeHtml(top.solusi)}</p>
      </div>
      <div class="detail-box">
        <h4>Perkiraan Biaya Servis</h4>
        <p class="cost-val">${escapeHtml(top.biaya)}</p>
        <p>${escapeHtml(top.biayaKet)}</p>
      </div>
      <div class="detail-box">
        <h4>Tips Pencegahan</h4>
        <p>${escapeHtml(top.pencegahan)}</p>
      </div>
    </div>`;

  // Daftar Peringkat Lengkap
  rankingListEl.innerHTML = result.ranking
    .map(
      (item, index) => `
      <div class="ranking-item ${index === 0 ? "rank-1" : ""}">
        <div class="ranking-row-top">
          <div class="ranking-title">
            <span>#${index + 1} ${escapeHtml(item.nama)}</span>
            <span class="badge ${escapeHtml(item.badgeClass)}">${escapeHtml(item.urgensi)}</span>
          </div>
          <span class="ranking-pct">${formatPersen(item.persen)}</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width: ${item.persen.toFixed(2)}%"></div>
        </div>
        <p class="ranking-note">
          <strong>Estimasi:</strong> ${escapeHtml(item.biaya)} &bull; ${escapeHtml(item.solusi)}
        </p>
      </div>`,
    )
    .join("");
}

/* ===== Proses Diagnosa ===== */
function jalankanDiagnosa() {
  if (selectedSet.size === 0) {
    validationMsgEl.hidden = false;
    validationMsgEl.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  const orderedCodes = DATA_SISTEM.gejala
    .filter((g) => selectedSet.has(g.kode))
    .map((g) => g.kode);

  lastResult = hitungBayes(orderedCodes);
  saveHistory(lastResult);
  renderHistory();
  renderHasil(lastResult);
  showView("hasil");
}

document
  .getElementById("btn-proses-bottom")
  .addEventListener("click", jalankanDiagnosa);
document
  .getElementById("btn-proses-sticky")
  .addEventListener("click", jalankanDiagnosa);

/* ===== Salin Ringkasan untuk Bengkel ===== */
function buatTeksRingkasan(result) {
  const mapGejala = new Map(DATA_SISTEM.gejala.map((g) => [g.kode, g.nama]));
  const top = result.ranking[0];
  const runnerUp = result.ranking[1];
  const lines = [
    "RINGKASAN CEK AWAL MOTOR (CekMatic)",
    `Waktu: ${result.waktu}`,
  ];

  const motorLine = [
    result.motor.tipe,
    result.motor.tahun ? `Thn ${result.motor.tahun}` : "",
    result.motor.km ? `${result.motor.km} km` : "",
  ]
    .filter(Boolean)
    .join(" | ");

  if (motorLine) lines.push(`Motor: ${motorLine}`);
  lines.push("");
  lines.push("Gejala yang dirasakan:");
  result.selectedCodes.forEach((kode) => {
    lines.push(`- ${mapGejala.get(kode) || kode}`);
  });
  lines.push("");
  lines.push(
    `Dugaan utama: ${top.nama} (${formatPersen(top.persen)}) — ${top.urgensi}`,
  );
  lines.push(
    `Kandidat kedua: ${runnerUp.nama} (${formatPersen(runnerUp.persen)})`,
  );
  lines.push(`Estimasi servis umum: ${top.biaya}`);
  lines.push(`Saran awal: ${top.solusi}`);
  return lines.join("\n");
}

document.getElementById("btn-copy").addEventListener("click", async () => {
  if (!lastResult) return;
  const teks = buatTeksRingkasan(lastResult);

  try {
    await navigator.clipboard.writeText(teks);
  } catch {
    const area = document.createElement("textarea");
    area.value = teks;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    document.body.removeChild(area);
  }

  copyToastEl.hidden = false;
  setTimeout(() => {
    copyToastEl.hidden = true;
  }, 3500);
});

document
  .getElementById("btn-ubah")
  .addEventListener("click", () => showView("diagnosa"));
document
  .getElementById("btn-print")
  .addEventListener("click", () => window.print());

/* ===== Inisialisasi ===== */
renderGejala();
renderHistory();
updateStickyBar();
