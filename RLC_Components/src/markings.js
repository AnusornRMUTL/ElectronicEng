// การแปลงหน่วยและรหัสที่ใช้ทั้งบทเรียนกับโมเดล
const nice = (n, max = 4) => Number(n.toPrecision(max)).toString();
function fmt(v, c = cat) {
  if (c === "R") {
    let a = Math.abs(v);
    return a >= 1e6
      ? nice(v / 1e6) + " MΩ"
      : a >= 1e3
        ? nice(v / 1e3) + " kΩ"
        : nice(v) + " Ω";
  }
  if (c === "C") {
    let a = Math.abs(v);
    return a >= 1
      ? nice(v) + " F"
      : a >= 1e-3
        ? nice(v * 1e3) + " mF"
        : a >= 1e-6
          ? nice(v * 1e6) + " µF"
          : a >= 1e-9
            ? nice(v * 1e9) + " nF"
            : nice(v * 1e12) + " pF";
  }
  let a = Math.abs(v);
  return a >= 1e-3
    ? nice(v * 1e3) + " mH"
    : a >= 1e-6
      ? nice(v * 1e6) + " µH"
      : nice(v * 1e9) + " nH";
}
function factorColor(exp) {
  if (exp === -2) return { name: "เงิน", hex: "#aeb8c2", factor: 0.01 };
  if (exp === -1) return { name: "ทอง", hex: "#d7aa4c", factor: 0.1 };
  if (exp >= 0 && exp <= 9)
    return { name: digitNames[exp], hex: digitColors[exp], factor: 10 ** exp };
  return null;
}
function getBands(v, n, precision = 5) {
  let sig = n === 4 ? 2 : 3;
  let t = n === 4 ? 5 : 1;
  if (!Number.isFinite(v) || v <= 0) return null;
  let exp = Math.floor(Math.log10(v)) - (sig - 1);
  let significant = Math.round(v / 10 ** exp);
  if (significant >= 10 ** sig) {
    significant = Math.floor(significant / 10);
    exp++;
  }
  if (exp < -2 || exp > 9) return null;
  let factor = factorColor(exp);
  if (!factor) return null;
  let digits = String(significant)
    .padStart(sig, "0")
    .split("")
    .map((x) => ({
      name: digitNames[+x],
      hex: digitColors[+x],
      label: "เลขนัยสำคัญ " + x,
      digit: +x,
    }));
  let tolerances = {
    1: { name: "น้ำตาล", hex: digitColors[1] },
    5: { name: "ทอง", hex: "#d7aa4c" },
    2: { name: "แดง", hex: digitColors[2] },
    10: { name: "เงิน", hex: "#aeb8c2" },
  };
  let tt = tolerances[t];
  let out = [
    ...digits,
    { ...factor, label: "ตัวคูณ ×" + 10 ** exp },
    { ...tt, label: "คลาดเคลื่อน ±" + t + "%" },
  ];
  if (n === 6)
    out.push({ name: "น้ำตาล", hex: digitColors[1], label: "TCR 100 ppm/K" });
  return {
    parts: out,
    actual: significant * 10 ** exp,
    exp,
    significant,
    tolerance: t,
    rounded:
      Math.abs(significant * 10 ** exp - v) >
      Math.max(1e-9, Math.abs(v) * 1e-8),
  };
}
function smdResistor(v, n = 3) {
  if (!Number.isFinite(v) || v < 0) return "นอกช่วงรหัส";
  if (v > 0 && v < 0.001) return fmt(v, "R");
  if (v === 0) return "0";
  if (v < 10) {
    let digits = v < 1 ? 3 : 2;
    return v
      .toFixed(digits)
      .replace(".", "R")
      .replace(/0+$/, "")
      .replace(/R$/, "R0");
  }
  let sig = n === 3 ? 2 : 3;
  let exp = Math.floor(Math.log10(v)) - (sig - 1);
  let significand = Math.round(v / 10 ** exp);
  if (significand >= 10 ** sig) {
    significand = Math.round(significand / 10);
    exp++;
  }
  if (exp < 0) {
    return v.toFixed(2).replace(".", "R").replace(/0+$/, "");
  }
  if (exp > 9) return fmt(v, "R");
  return String(significand).padStart(sig, "0") + exp;
}
function capCode(v) {
  let pf = v * 1e12;
  if (pf < 10) {
    return nice(pf, 3).replace(".", "p");
  }
  let exponent = Math.floor(Math.log10(pf)) - 1;
  let significant = Math.round(pf / 10 ** exponent);
  if (significant === 100) {
    significant = 10;
    exponent++;
  }
  if (exponent < 0 || exponent > 9) return fmt(v, "C");
  return String(significant) + exponent;
}
function lCode(v) {
  let uh = v * 1e6;
  if (uh < 1) return fmt(v, "L");
  if (uh < 10) return nice(uh, 3).replace(".", "R");
  let exponent = Math.floor(Math.log10(uh)) - 1;
  let significant = Math.round(uh / 10 ** exponent);
  if (significant === 100) {
    significant = 10;
    exponent++;
  }
  return exponent <= 9 ? "" + significant + exponent : fmt(v, "L");
}
function codeAndSteps() {
  let mode = chosen.mode;
  let steps = [],
    code = "",
    subtitle = "",
    warnings = [];
  let swatches = [];
  if (mode === "bands" || mode === "indbands") {
    let input = mode === "indbands" ? val * 1e6 : val;
    let b = getBands(input, bands);
    if (b) {
      swatches = b.parts;
      code = b.parts.map((x) => x.name).join(" · ");
      subtitle =
        bands +
        " แถบ · " +
        (mode === "indbands"
          ? "สาธิตรูปแบบรหัสสีที่ตีความเป็น µH"
          : "อ้างอิงมาตรฐานรหัสสีตัวต้านทาน");
      steps = [
        `${b.parts
          .slice(0, bands === 4 ? 2 : 3)
          .map((x) => x.name)
          .join(" + ")} → ตัวเลข ${b.significant}`,
        `${b.parts[bands === 4 ? 2 : 3].name} → คูณด้วย 10^${b.exp}`,
        `${b.significant} × 10^${b.exp} = ${nice(b.actual)} ${mode === "indbands" ? "µH" : "Ω"}`,
        `Tolerance ±${b.tolerance}%${bands === 6 ? " และ TCR 100 ppm/K" : ""}`,
      ];
      if (b.rounded)
        warnings.push(
          "ค่าที่กรอกไม่สามารถแทนได้ตรงด้วยจำนวนแถบสีนี้ ระบบปัดเป็นค่าที่ใกล้เคียง: " +
            fmt(mode === "indbands" ? b.actual * 1e-6 : b.actual),
        );
    } else {
      code = "N/A";
      subtitle = "อยู่นอกช่วงรหัสสีที่โมเดลรองรับ";
      steps = ["ปรับค่าให้อยู่ในช่วงที่ใช้รหัสสีได้"];
      warnings.push(
        "รูปแบบนี้ไม่สามารถแสดงค่า " + fmt(val) + " ด้วยชุดแถบสีที่กำหนดได้",
      );
    }
    if (mode === "indbands")
      warnings.push(
        "รหัสสีคอยล์ไม่ได้ใช้รูปแบบเหมือนตัวต้านทานในทุกผู้ผลิต; โมเดลนี้เป็นตัวอย่างการเรียนรู้เท่านั้น",
      );
  } else if (mode === "smd" || mode === "zero") {
    code =
      mode === "zero"
        ? "0"
        : smdResistor(
            val,
            chosen.id === "r-shunt" ? 4 : tolerance === 1 ? 4 : 3,
          );
    subtitle =
      mode === "zero"
        ? "รหัส 0 แทนตัวเชื่อมจุดวงจร"
        : "รหัส SMD แบบ 3/4 ตัวเลข หรือ R แทนจุดทศนิยม";
    if (mode === "zero") {
      steps = [
        "เลข 0 บนชิปใช้บ่งชี้ตัวต้านทานแบบจัมเปอร์",
        "ใช้งานเป็นทางเชื่อม ไม่ใช่ตัวต้านทาน 0.000 Ω อุดมคติ",
        "วัดด้วยมัลติมิเตอร์เพื่อยืนยันวงจร",
      ];
    } else if (code.includes("R")) {
      steps = [
        "ตัวอักษร R คือจุดทศนิยม",
        `${code.replace("R", ".")} Ω เป็นค่าที่พิมพ์บนชิป`,
        `อ่านเป็น ${fmt(val)} (ตัวอย่าง)`,
      ];
    } else {
      let n = code.length,
        sg = code.slice(0, n - 1),
        e = +code.at(-1);
      steps = [
        `เลขนัยสำคัญ = ${sg}`,
        `ตัวสุดท้าย ${e} หมายถึง ×10^${e}`,
        `${sg} × 10^${e} = ${fmt(+sg * 10 ** e)}`,
      ];
    }
    if (chosen.pkg === "0402" || chosen.pkg === "0603")
      warnings.push(
        "ขนาดชิปเล็กบางรุ่นไม่มีข้อความจริง; โหมดตัวอย่างนี้ใช้เพื่อฝึกการแปลงรหัสเท่านั้น",
      );
  } else if (mode === "capcode") {
    code = capCode(val);
    subtitle = "รหัส 3 หลักของตัวเก็บประจุ (ตีความเป็น pF)";
    if (/^\d{3}$/.test(code)) {
      let significant = +code.slice(0, 2),
        exp = +code[2];
      steps = [
        `เลข 2 หลักแรก: ${significant}`,
        `หลักสุดท้าย: เพิ่มศูนย์ ${exp} ตัว (×10^${exp} pF)`,
        `${significant} × 10^${exp} pF = ${fmt(significant * 10 ** exp * 1e-12, "C")}`,
      ];
    } else {
      steps = [
        "ค่าต่ำอาจใช้สัญลักษณ์ p แทนจุดทศนิยม",
        "รูปแบบรหัสขึ้นกับผู้ผลิต/ชนิดตัวถัง",
      ];
    }
  } else if (mode === "capprint") {
    code = fmt(val, "C") + "  " + voltage + "V";
    subtitle = "สาธิตตัวอักษรพิมพ์ค่าความจุและแรงดันพิกัด";
    steps = [
      `ความจุที่กำหนด = ${fmt(val, "C")}`,
      `แรงดันพิกัดที่แสดง = ${voltage} V`,
      `สังเกตสัญลักษณ์ขั้ว (+/−) ถ้าเป็นชนิดมีขั้ว`,
    ];
    if (["c-electro", "c-axiale", "c-smdalu", "c-super"].includes(chosen.id))
      warnings.push(
        chosen.id === "c-smdalu"
          ? "V-chip SMD electrolytic ใช้แถบสีดำบนฝาด้านบนบอกขั้วลบ (−) และฐานพลาสติกตัดมุมเฉียงบอกขั้วบวก (+)"
          : chosen.id === "c-axiale"
            ? "Axial electrolytic มีร่องบีบคอ (crimp groove) ฝั่งขั้วบวก (+) และแถบลูกศรชี้ไปฝั่งขั้วลบ (−)"
            : "Electrolytic / Supercapacitor มีแถบขั้วลบ (−) ข้างกระป๋อง และขาขั้วบวก (+) จะยาวกว่าขาขั้วลบ (−)",
      );
    if (["c-tantsmd", "c-polymer"].includes(chosen.id))
      warnings.push(
        "SMD Tantalum / Polymer แบบหล่อตัวถังใช้แถบบนผิวด้านบนบ่งชี้ขั้วบวก (+) ซึ่งตรงข้ามกับ Aluminum Electrolytic ที่แถบบอกขั้วลบ (−)",
      );
  } else if (mode === "lprint") {
    code = lCode(val);
    subtitle = "รหัสตัวเหนี่ยวนำตัวอย่าง (โดยสมมติหน่วย µH)";
    steps = [
      `ค่าตัวเหนี่ยวนำ = ${fmt(val, "L")}`,
      code.includes("R")
        ? "R ใช้แทนจุดทศนิยม"
        : `ตัวอย่างรหัส ${code} อาจใช้สองหลักแรกและตัวคูณในหน่วย µH`,
      "ต้องยืนยันวิธีอ่านจาก datasheet",
    ];
    warnings.push(
      "ไม่มีระบบรหัสคอยล์ที่เป็นสากลสำหรับทุกยี่ห้อ โมเดลแสดงเพียงรูปแบบที่พบบ่อย",
    );
    if (chosen.id === 'l-drum') warnings.push("รูปทรงจาก KiCad 10: Fastron 07HCP Ø8.7 mm ระยะขา 5.00 mm ข้อความด้านบนเป็นตัวอย่างสำหรับบทเรียน ไม่ใช่สกรีนโรงงาน และไม่ได้ระบุค่าความเหนี่ยวนำจริงของรุ่นนี้");
  } else if (mode === "ferrite") {
    code = "600Ω @ 100MHz";
    subtitle = "ตัวอย่างสเปก Ferrite bead: อิมพีแดนซ์ที่ความถี่ระบุ";
    steps = [
      "Ferrite bead เน้นการลดสัญญาณรบกวนความถี่สูง",
      "ค่าตัวอย่าง 600 Ω ที่ 100 MHz ไม่ใช่ค่า L = 600 Ω",
      "อ่านกราฟ impedance vs frequency และ rated current จาก datasheet",
    ];
    warnings.push(
      "ค่าในช่องด้านซ้ายไม่ใช่ค่าที่ใช้ระบุ Ferrite bead รุ่นจริง; ต้องใช้ข้อมูล impedance / frequency / current",
    );
  } else if (mode === "print" && cat === "R") {
    code = fmt(val, "R") + (chosen.id === "r-wire" ? " 5W" : "");
    subtitle = "พิมพ์ค่าความต้านทานบนตัวถัง";
    steps = [
      `สังเกตตัวเลข ${code}`,
      `ค่า = ${fmt(val, "R")}`,
      "ประเภทปรับค่าได้ต้องใช้มัลติมิเตอร์วัดค่าจริงหลังปรับ",
    ];
  } else if (mode === "blank") {
    code = "ไม่มีรหัสบนตัว";
    subtitle = "อุปกรณ์ขนาดเล็กหรือบางรุ่นไม่แสดงค่าบนตัวถัง";
    steps = [
      "ตรวจ BOM/ตำแหน่งบน PCB และรหัสอุปกรณ์",
      "อ้างอิง part number จากผู้ผลิต",
      "วัดด้วยเครื่องมือที่เหมาะสม เช่น LCR meter",
    ];
    warnings.push("ห้ามสรุปค่าโดยดูจากสี/ขนาดของ MLCC หรือ SMD ที่ไม่มีรหัส");
  } else {
    code = fmt(val);
    subtitle = "ค่าที่ตั้งไว้เพื่อการเรียนรู้";
    steps = [
      "อ่านค่าและชนิดจากแผนผัง/บัญชีอุปกรณ์",
      "ตรวจสอบพิกัดไฟฟ้าจาก datasheet",
    ];
  }
  const capacitorModels = {
    'c-tantalum': 'CP_Radial_Tantal_D5.0mm_P5.00mm',
    'c-electro': 'CP_Radial_D10.0mm_P2.50mm_P5.00mm',
    'c-disc': 'C_Disc_D7.0mm_W2.5mm_P5.00mm',
  };
  if (capacitorModels[chosen.id]) {
    steps.push('รูปทรง KiCad 10: '+capacitorModels[chosen.id]+'.step');
    warnings.push('ข้อความค่าบนโมเดลเป็นตัวอย่างสำหรับบทเรียน ไม่ใช่สกรีนโรงงานหรือสเปกประจำรุ่นของไฟล์ CAD');
  }
  if (chosen.id === 'c-tantalum')
    warnings.push('แถบสีเดิมของโมเดลไม่ได้ยืนยันขั้วในบทเรียนนี้ ก่อนต่อ tantalum ต้องตรวจเครื่องหมาย + และ datasheet ของชิ้นจริง');
  if (chosen.id === 'c-axiale')
    steps.push('สังเกตร่องบีบคอ (Crimp groove) ฝั่งขั้วบวก (+) และแถบลูกศรชี้ไปฝั่งขั้วลบ (−)');
  return { code, subtitle, steps, swatches, warnings };
}
