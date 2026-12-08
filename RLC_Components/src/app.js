// ควบคุมคลังอุปกรณ์ แบบฟอร์ม และคำอธิบายการอ่านค่า
function modeFor(p) {
  if (p.mode === "bands" || p.mode === "indbands") return p.mode;
  if (p.mode === "smd" || p.mode === "zero") return "smd";
  return p.mode;
}
function pickValue(p) {
  if (p.id === "r-zero") return 0;
  if (p.id === "r-shunt") return 0.01;
  if (p.id === "l-ferrite") return 1e-6;
  if (p.cat === "R")
    return p.mode === "print" ? (p.id === "r-wire" ? 100 : 10000) : 4700;
  if (p.cat === "L") return p.id === "l-rf" ? 100e-9 : 4.7e-6;
  if (p.cat === "C")
    return p.id === "c-super"
      ? 1
      : p.id === "c-electro" || p.id === "c-axiale" || p.id === "c-smdalu"
        ? 100e-6
        : p.id === "c-tantalum" || p.id === "c-tantsmd" || p.id === "c-polymer"
          ? 10e-6
          : 100e-9;
}
function setCat(v) {
  cat = v;
  filter = "ALL";
  chosen = catalog.find((p) => p.cat === v);
  val = pickValue(chosen);
  bands = chosen.bands || 4;
  $("search").value = "";
  updateCategoryUI();
  renderCatalog();
  renderPart();
}
function updateCategoryUI() {
  document
    .querySelectorAll(".tab")
    .forEach((e) => e.classList.toggle("active", e.dataset.cat === cat));
  document
    .querySelectorAll(".filter")
    .forEach((e) => e.classList.toggle("active", e.dataset.filter === filter));
  $("lessonSummary").innerHTML =
    cat === "R"
      ? "R (Resistor) ทำหน้าที่จำกัดกระแสและแบ่งแรงดัน หน่วยเป็น Ω; แบบ Axial ใช้แถบสี 4/5/6 แถบ และ Chip SMD อาจพิมพ์รหัสตัวเลข"
      : cat === "L"
        ? "L (Inductor) เก็บพลังงานในสนามแม่เหล็ก หน่วยเป็น H; มีทั้งแกนเฟอร์ไรต์ แกนอากาศ โทโรอิด และคอยล์กำลัง โดยรหัส SMD ไม่ได้เป็นสากลทุกยี่ห้อ"
        : "C (Capacitor) เก็บประจุไฟฟ้า หน่วยเป็น F; มีทั้งชนิดไม่มีขั้ว (เช่น ceramic/film) และมีขั้ว (เช่น electrolytic/tantalum) ต้องตรวจสอบขั้วก่อนต่อวงจร";
  $("realworld").textContent =
    cat === "R"
      ? "แถบสีตัวต้านทานเริ่มอ่านจากด้านที่กลุ่มแถบชิดกว่า หรือด้านตรงข้ามแถบ tolerance สำหรับ SMD ตัวเล็กอาจไม่มีข้อความเลย"
      : cat === "L"
        ? "รหัส “100” บนตัวเหนี่ยวนำบางรุ่นหมายถึง 10 µH แต่บางรุ่นใช้รหัสอื่นหรือไม่มีรหัสเลย ต้องตรวจสอบเอกสารผู้ผลิตเสมอ"
        : "MLCC SMD มักไม่มีตัวหนังสือ จึงอ่านค่าด้วยสายตาไม่ได้ และตัวเก็บประจุที่มีขั้วต้องแยกให้ชัดว่าแถบกำกับด้านบวกหรือด้านลบ";
  $("legend").innerHTML =
    cat === "R"
      ? [
          "0|ดำ",
          "#15191c",
          "1|น้ำตาล",
          "#7b4228",
          "2|แดง",
          "#c43b38",
          "3|ส้ม",
          "#f18a34",
          "4|เหลือง",
          "#f6cf43",
          "5|เขียว",
          "#42a16a",
          "6|น้ำเงิน",
          "#3789d4",
          "7|ม่วง",
          "#9253ba",
          "8|เทา",
          "#9ca6ab",
          "9|ขาว",
          "#f4f2df",
          "±5%|ทอง",
          "#d6ae45",
        ]
          .filter((_, i) => i % 2 === 0)
          .map(
            (e, i) =>
              `<span class="legend-item"><span class="dot" style="background:${[...digitColors, "#d6ae45"][i]}"></span>${e.split("|").join(" · ")}</span>`,
          )
          .join("")
      : cat === "L"
        ? [
            "แกนเฟอร์ไรต์",
            "แกนอากาศ",
            "Toroid",
            "Shielded",
            "Unshielded",
            "Common-mode",
            "Ferrite bead",
          ]
            .map((v) => `<span class="tip">${v}</span>`)
            .join("")
        : [
            "Ceramic (ไม่มีขั้ว)",
            "Film (ไม่มีขั้ว)",
            "Electrolytic (มีขั้ว)",
            "Tantalum (มีขั้ว)",
            "MLCC (ไม่มีขั้ว)",
            "Polymer (มีขั้ว)",
          ]
            .map((v) => `<span class="tip">${v}</span>`)
            .join("");
}
function renderCatalog() {
  let q = $("search").value.trim().toLowerCase();
  let arr = catalog.filter(
    (p) =>
      p.cat === cat &&
      (filter === "ALL" || p.mount === filter) &&
      [p.name, p.desc, p.pkg].join(" ").toLowerCase().includes(q),
  );
  $("catalog").innerHTML =
    arr
      .map(
        (p) =>
          `<button class="part ${chosen.id === p.id ? "active" : ""}" data-id="${p.id}"><span class="part-icon">${p.icon}</span><span><span class="part-title">${p.name}</span><span class="part-meta">${p.pkg}<span class="tag">${p.mount}</span></span></span></button>`,
      )
      .join("") || '<div class="empty">ไม่พบอุปกรณ์ที่ค้นหา</div>';
  $("countLabel").textContent = arr.length + " รายการ";
  document.querySelectorAll(".part").forEach(
    (e) =>
      (e.onclick = () => {
        chosen = catalog.find((x) => x.id === e.dataset.id);
        val = pickValue(chosen);
        bands = chosen.bands || 4;
        renderCatalog();
        renderPart();
      }),
  );
}
function scaleUnitToValue() {
  let preferred = units[cat].find(
    (u) => Math.abs(val / u[1]) >= 1 && Math.abs(val / u[1]) < 1000,
  );
  if (!preferred) {
    preferred =
      val === 0
        ? units[cat][0]
        : units[cat].reduce(
            (best, u) =>
              Math.abs(Math.log10(Math.max(val, 1e-15) / u[1])) <
              Math.abs(Math.log10(Math.max(val, 1e-15) / best[1]))
                ? u
                : best,
            units[cat][0],
          );
  }
  return preferred;
}
function buildInput() {
  let [s, f] = scaleUnitToValue();
  $("unitValue").innerHTML = units[cat]
    .map(([name]) => `<option value="${name}">${name}</option>`)
    .join("");
  $("unitValue").value = s;
  $("numberValue").value = nice(val / f, 6);
  $("numberValue").style.borderColor = "";
  let m = chosen.mode;
  $("extraLabel").textContent =
    m === "bands" || m === "indbands"
      ? "แถบสี"
      : cat === "C"
        ? "แรงดันทน (V)"
        : cat === "R"
          ? "ความคลาดเคลื่อน"
          : "รูปแบบรหัส";
  if (m === "bands" || m === "indbands") {
    $("extraOption").innerHTML =
      '<option value="4">4 แถบ</option><option value="5">5 แถบ</option><option value="6">6 แถบ</option>';
    $("extraOption").value = String(bands);
  } else if (cat === "C") {
    $("extraOption").innerHTML = [6.3, 10, 16, 25, 35, 50, 100, 250]
      .map((x) => `<option value="${x}">${x} V</option>`)
      .join("");
    $("extraOption").value = String(voltage);
  } else if (cat === "R") {
    $("extraOption").innerHTML =
      '<option value="5">±5%</option><option value="1">±1%</option>';
    $("extraOption").value = String(tolerance);
  } else {
    $("extraOption").innerHTML = '<option value="auto">ผู้ผลิต</option>';
    $("extraOption").value = "auto";
  }
  $("extraOption").disabled =
    chosen.mode === "blank" ||
    chosen.mode === "ferrite" ||
    chosen.mode === "zero";
  $("numberValue").disabled =
    chosen.mode === "ferrite" || chosen.mode === "zero";
  $("unitValue").disabled = chosen.mode === "ferrite" || chosen.mode === "zero";
}
function renderPart(rebuild = true, preserveInput = false) {
  if (!preserveInput) buildInput();
  $("partName").textContent = chosen.name;
  $("partDesc").textContent = chosen.desc;
  $("devicePath").textContent =
    (cat === "R" ? "RESISTOR" : cat === "C" ? "CAPACITOR" : "INDUCTOR") +
    " / " +
    (chosen.mount === "THT" ? "THROUGH-HOLE" : "SURFACE-MOUNT") +
    " / " +
    chosen.pkg;
  $("currentValue").textContent =
    chosen.mode === "ferrite" ? "600 Ω @ 100 MHz" : fmt(val);
  let d = codeAndSteps();
  if (chosen.id === 'r-pot') {
    d.steps.push('รูปทรงอ้างอิง Bourns PTV09A แบบติดตั้งบนแผงวงจร แกน 15 มม. ข้อความค่าบนตัวถังเป็นภาพประกอบบทเรียน ค่านี้คือความต้านทานรวม ไม่ใช่ค่าที่ขากลางตามมุมหมุน');
  }
  if (chosen.id === 'r-trim') {
      d.steps.push('รูปทรงอ้างอิง STEP Bourns 3296W จาก KiCad 10 มี 3 ขา ข้อความบนตัวถังเป็นค่าตัวอย่างในบทเรียน แสดงความต้านทานรวม ไม่ใช่ค่าระหว่างขากลางกับขาปลายตามตำแหน่งสกรู');
    }
    if (chosen.id === 'r-sip') {
      d.steps.push('รูปทรงอ้างอิง STEP R_Array_SIP8 จาก KiCad 10 ข้อความบนตัวถังเป็นค่าตัวอย่างต่อหนึ่งตัวต้านทาน การต่อภายในและขาร่วมต้องตรวจ datasheet ของรุ่นจริง ไม่ใช้จำนวนขาตัดสินวงจรภายใน');
    }
    currentMark = d.code;
  dataWarning = d.warnings.join(" ");
  $("bigCode").textContent = d.code;
  $("codeSubtitle").textContent = d.subtitle;
  $("steps").innerHTML = d.steps
    .map(
      (t, i) =>
        `<div class="step"><div class="step-num">${i + 1}</div><span>${t}</span></div>`,
    )
    .join("");
  $("bandSwatches").innerHTML = d.swatches.length
    ? d.swatches
        .map(
          (x) =>
            `<div class="band" title="${x.label}" style="background:${x.hex};color:${x.name === "ขาว" || x.name === "เหลือง" || x.name === "เงิน" ? "#172132" : "white"}">${x.name.slice(0, 2)}</div>`,
        )
        .join("")
    : '<span class="muted mini">' + d.subtitle + "</span>";
  $("explain").innerHTML = d.swatches.length
    ? d.swatches
        .map((x, i) => `${i + 1}. ${x.label}`)
        .join('<span style="color:#65809a"> &nbsp;•&nbsp; </span>')
    : '<strong style="color:var(--aqua)">' +
      d.code +
      "</strong> · " +
      d.steps.join(" → ");
  $("warnBox").style.display = d.warnings.length ? "block" : "none";
  $("warnBox").textContent = dataWarning;
  renderPresets();
  if (rebuild) {
    buildScene();
    draw3D();
  }
}
function renderPresets() {
  let arr = presetBase[cat];
  if (chosen.id === "r-zero") arr = [0];
  if (chosen.id === "r-shunt")
    arr = [0.001, 0.005, 0.01, 0.02, 0.05, 0.1, 0.22, 1];
  if (chosen.id === "c-super") arr = [0.1, 0.22, 0.47, 1, 2.7, 5, 10];
  $("presets").innerHTML = arr
    .map(
      (v) =>
        `<button class="opt ${Math.abs(v - val) < Math.abs(v) * 1e-8 + 1e-16 ? "active" : ""}" data-preset="${v}">${fmt(v)}</button>`,
    )
    .join("");
  document.querySelectorAll(".opt").forEach(
    (e) =>
      (e.onclick = () => {
        val = Number(e.dataset.preset);
        renderPart();
      }),
  );
}
$("catTabs").onclick = (e) => {
  let x = e.target.closest("[data-cat]");
  if (x) setCat(x.dataset.cat);
};
$("filters").onclick = (e) => {
  let x = e.target.closest("[data-filter]");
  if (x) {
    filter = x.dataset.filter;
    updateCategoryUI();
    renderCatalog();
  }
};
$("search").oninput = renderCatalog;
function readInput() {
  let v = Number($("numberValue").value),
    scale = units[cat].find((x) => x[0] === $("unitValue").value)?.[1] || 1;
  if (
    $("numberValue").value.trim() === "" ||
    !Number.isFinite(v * scale) ||
    v < 0
  ) {
    $("numberValue").style.borderColor = "#ff7474";
    return;
  }
  $("numberValue").style.borderColor = "";
  val = v * scale;
  renderPart();
}
$("numberValue").addEventListener("input", () => {
  let v = Number($("numberValue").value),
    scale = units[cat].find((x) => x[0] === $("unitValue").value)?.[1] || 1;
  if (
    $("numberValue").value.trim() === "" ||
    !Number.isFinite(v * scale) ||
    v < 0
  )
    return;
  $("numberValue").style.borderColor = "";
  val = v * scale;
  renderPart(true, true);
});
$("numberValue").addEventListener("change", readInput);
$("unitValue").addEventListener("change", readInput);
$("extraOption").addEventListener("change", () => {
  if (chosen.mode === "bands" || chosen.mode === "indbands") {
    bands = +$("extraOption").value;
  } else if (cat === "C") {
    voltage = +$("extraOption").value;
  } else if (cat === "R") {
    tolerance = +$("extraOption").value;
  }
  renderPart();
});
$("resetAll").onclick = () => {
  yaw = -0.38;
  pitch = 0.3;
  zoom = 1;
  spinning = false;
  tolerance = 5;
  voltage = 25;
  $("autoRotate").textContent = "▶ หมุนอัตโนมัติ";
  setCat("R");
};
