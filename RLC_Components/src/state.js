"use strict";
// สถานะร่วมของ classic scripts; ดูลำดับโหลดใน index.html
const $ = (id) => document.getElementById(id);
let cat = "R",
  filter = "ALL",
  chosen = catalog[0],
  val = 4700,
  bands = 4,
  tolerance = 5,
  voltage = 25,
  yaw = -0.38,
  pitch = 0.3,
  zoom = 1,
  spinning = false,
  drag = false,
  dragLast = null,
  scene = [],
  labels = [],
  currentMark = "",
  dataWarning = "";
