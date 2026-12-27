// ===== Ambil elemen dari HTML =====
const kamera = document.getElementById("kamera");
const tombol = document.getElementById("tombol");
const hitung = document.getElementById("hitung");
const hasil = document.getElementById("hasil");
const unduh = document.getElementById("unduh");
const wadah = document.getElementById("bingkai");

// ===== Daftar bingkai =====
const daftarBingkai = [
  { nama: "Merah Muda", atas: "#f9c5d5", bawah: "#fde8ef", teks: "#5a2a3a" },
  { nama: "Lemon", atas: "#fff3a0", bawah: "#ffc38a", teks: "#6b3d00" },
  { nama: "Malam", atas: "#1b1f3b", bawah: "#4a4e8c", teks: "#ffffff" },
];
let bingkaiDipilih = daftarBingkai[0];

// ===== Kamera =====
async function nyalakanKamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    kamera.srcObject = stream;
    kamera.style.transform = "scaleX(-1)";
  } catch (error) {
    alert("Kamera tidak bisa dibuka: " + error.message);
  }
}

// ===== Ambil foto =====
function tunggu(ms) {
  return new Promise(function (selesai) {
    setTimeout(selesai, ms);
  });
}

function jepret() {
  const canvas = document.createElement("canvas");
  canvas.width = kamera.videoWidth;
  canvas.height = kamera.videoHeight;

  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(kamera, 0, 0);

  canvas.style.width = "200px";
  hasil.appendChild(canvas);
}

async function mulaiFoto() {
  if (!kamera.videoWidth) {
    alert("Kamera belum siap");
    return;
  }
  tombol.disabled = true;
  hasil.innerHTML = "";

  for (let foto = 1; foto <= 4; foto++) {
    for (let detik = 3; detik >= 1; detik--) {
      hitung.textContent = detik;
      await tunggu(1000);
    }
    hitung.textContent = "📸";
    jepret();
    await tunggu(500);
  }

  hitung.textContent = "Selesai!";
  tombol.disabled = false;
}

// ===== Tampilkan pilihan bingkai =====
daftarBingkai.forEach(function (b, i) {
  const pilihan = document.createElement("button");
  pilihan.textContent = b.nama;
  pilihan.style.background = `linear-gradient(${b.atas}, ${b.bawah})`;
  pilihan.style.color = b.teks;
  if (i === 0) pilihan.classList.add("aktif");

  pilihan.addEventListener("click", function () {
    bingkaiDipilih = b;
    wadah.querySelector(".aktif").classList.remove("aktif");
    pilihan.classList.add("aktif");
  });
  wadah.appendChild(pilihan);
});

// ===== Jalankan =====
tombol.addEventListener("click", mulaiFoto);
unduh.addEventListener("click", unduhStrip);
nyalakanKamera();
// ===== Upload foto =====
const upload = document.getElementById("upload");
const bw = document.getElementById("bw");

upload.addEventListener("change", async function () {
  if (tombol.disabled) return;
  if (upload.files.length !== 4) {
    alert("Pilih tepat 4 foto ya");
    return;
  }
  hasil.innerHTML = "";

  for (const file of upload.files) {
    const gambar = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 480;

    // perbesar lalu potong bagian tengah agar tidak gepeng
    const skala = Math.max(640 / gambar.width, 480 / gambar.height);
    const w = gambar.width * skala;
    const h = gambar.height * skala;
    canvas
      .getContext("2d")
      .drawImage(gambar, (640 - w) / 2, (480 - h) / 2, w, h);

    canvas.style.width = "200px";
    hasil.appendChild(canvas);
  }
  upload.value = "";
});

// ===== Filter hitam putih =====
bw.addEventListener("change", function () {
  hasil.classList.toggle("hitam-putih", bw.checked);
});

function jadikanHitamPutih(ctx, x, y, w, h) {
  const data = ctx.getImageData(x, y, w, h);
  const p = data.data;
  for (let i = 0; i < p.length; i += 4) {
    const abu = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
    p[i] = p[i + 1] = p[i + 2] = abu;
  }
  ctx.putImageData(data, x, y);
}

// ===== Strip dan stiker =====
const strip = document.getElementById("strip");
const ctxStrip = strip.getContext("2d");
let daftarStiker = [];
let dipegang = null;
let timerHapus;
let awal;

function gambarStrip() {
  const foto = hasil.querySelectorAll("canvas");
  if (foto.length < 4) return;

  const lebar = 600,
    jarak = 30,
    bawah = 120;
  const tinggi = (lebar * foto[0].height) / foto[0].width;
  strip.width = lebar + jarak * 2;
  strip.height = (tinggi + jarak) * 4 + jarak + bawah;

  const gradasi = ctxStrip.createLinearGradient(0, 0, 0, strip.height);
  gradasi.addColorStop(0, bingkaiDipilih.atas);
  gradasi.addColorStop(1, bingkaiDipilih.bawah);
  ctxStrip.fillStyle = gradasi;
  ctxStrip.fillRect(0, 0, strip.width, strip.height);

  foto.forEach(function (f, i) {
    const y = jarak + i * (tinggi + jarak);
    ctxStrip.drawImage(f, jarak, y, lebar, tinggi);
    if (bw.checked) jadikanHitamPutih(ctxStrip, jarak, y, lebar, tinggi);
  });

  ctxStrip.fillStyle = bingkaiDipilih.teks;
  ctxStrip.textAlign = "center";
  ctxStrip.textBaseline = "alphabetic";
  ctxStrip.font = "48px cursive";
  ctxStrip.fillText("Photobooth Saya", strip.width / 2, strip.height - 50);

  ctxStrip.textBaseline = "middle";
  ctxStrip.font = "90px sans-serif";
  daftarStiker.forEach(function (s) {
    ctxStrip.fillText(s.emoji, s.x, s.y);
  });
}

function unduhStrip() {
  if (hasil.querySelectorAll("canvas").length < 4) {
    alert("Siapkan 4 foto dulu ya");
    return;
  }
  gambarStrip();
  const link = document.createElement("a");
  link.download = "photobooth.png";
  link.href = strip.toDataURL("image/png");
  link.click();
}

// tombol stiker
["🎀", "⭐", "🧁", "🎄", "💖"].forEach(function (emoji) {
  const b = document.createElement("button");
  b.textContent = emoji;
  b.addEventListener("click", function () {
    daftarStiker.push({ emoji: emoji, x: 330, y: 200 });
    gambarStrip();
  });
  document.getElementById("stiker").appendChild(b);
});

// geser dan hapus
function posisi(e) {
  const r = strip.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) * strip.width) / r.width,
    y: ((e.clientY - r.top) * strip.height) / r.height,
  };
}

strip.addEventListener("pointerdown", function (e) {
  awal = posisi(e);
  dipegang = [...daftarStiker].reverse().find(function (s) {
    return Math.abs(s.x - awal.x) < 60 && Math.abs(s.y - awal.y) < 60;
  });
  if (!dipegang) return;
  strip.setPointerCapture(e.pointerId);
  timerHapus = setTimeout(function () {
    daftarStiker.splice(daftarStiker.indexOf(dipegang), 1);
    dipegang = null;
    gambarStrip();
  }, 800);
});

strip.addEventListener("pointermove", function (e) {
  if (!dipegang) return;
  const p = posisi(e);
  if (Math.hypot(p.x - awal.x, p.y - awal.y) > 15) clearTimeout(timerHapus);
  dipegang.x = p.x;
  dipegang.y = p.y;
  gambarStrip();
});

function lepas() {
  clearTimeout(timerHapus);
  dipegang = null;
}
strip.addEventListener("pointerup", lepas);
strip.addEventListener("pointercancel", lepas);
strip.addEventListener("contextmenu", function (e) {
  e.preventDefault();
});

// gambar ulang jika foto, bingkai, atau filter berubah
new MutationObserver(gambarStrip).observe(hasil, { childList: true });
wadah.addEventListener("click", gambarStrip);
bw.addEventListener("change", gambarStrip);

// ===== Kilauan =====
for (let i = 0; i < 25; i++) {
  const k = document.createElement("span");
  k.className = "kilau";
  k.textContent = "✦";
  k.style.left = Math.random() * 100 + "%";
  k.style.top = Math.random() * 100 + "%";
  k.style.animationDelay = Math.random() * 2 + "s";
  document.body.appendChild(k);
}
