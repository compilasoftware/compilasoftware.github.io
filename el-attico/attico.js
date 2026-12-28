// El Áttico: datos y calendario compartidos por la página y el calendario del dueño.
// Muestra: todo se guarda en este navegador (localStorage), no sale del aparato.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
const MES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIA = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

// ---------- fechas: texto "2027-01-09", se comparan directo ----------
const iso = f => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`;
const aFecha = s => { const [a, m, d] = s.split("-").map(Number); return new Date(a, m - 1, d, 12); };
const suma = (s, n) => { const f = aFecha(s); f.setDate(f.getDate() + n); return iso(f); };
const HOY = iso(new Date());
const largo = s => { const f = aFecha(s); return `${DIA[f.getDay()]} ${f.getDate()} de ${MES[f.getMonth()]}`; };
const rango = r => {
  if (r.a === r.b) return largo(r.a);
  const x = aFecha(r.a), y = aFecha(r.b);
  return x.getMonth() === y.getMonth() ? `${DIA[x.getDay()]} ${x.getDate()} al ${DIA[y.getDay()]} ${y.getDate()} de ${MES[y.getMonth()]}` : `${largo(r.a)} al ${largo(r.b)}`;
};
// en la última semana del mes conviene abrir directo en el que viene
const ARRANCA = aFecha(suma(HOY, 7)).getMonth() !== aFecha(HOY).getMonth() ? 1 : 0;
const mayus = s => s[0].toUpperCase() + s.slice(1);

// ---------- datos ----------
const CLAVE = "el-attico-1";
function ejemplo() {
  let s = suma(HOY, 1); while (aFecha(s).getDay() !== 6) s = suma(s, 1); // próximo sábado
  const sab = n => suma(s, 7 * n);
  return { id: 20, r: [
    { id: 1, a: sab(0), b: suma(sab(0), 1), n: "Verónica", per: 14, est: "ok", ej: 1 },
    { id: 2, a: suma(sab(2), -1), b: suma(sab(2), 1), n: "Damián", per: 20, est: "ok", ej: 1 },
    { id: 3, a: sab(4), b: sab(4), n: "Cumple de Julia", per: 25, est: "ok", ej: 1 },
    { id: 4, a: sab(6), b: suma(sab(6), 3), n: "Romina", per: 10, est: "ok", ej: 1 },
    { id: 5, a: sab(1), b: suma(sab(1), 1), n: "Marcela", per: 18, est: "ped", ej: 1, msg: "Somos la familia, festejamos los 70 de mi mamá. Queremos hacer un asado y quedarnos a dormir." },
    { id: 6, a: sab(1), b: sab(1), n: "Nicolás", per: 30, est: "ped", ej: 1, msg: "Es para una fiesta con amigos, con música hasta tarde." }] };
}
let memoria = null;
function lee() {
  try { const t = localStorage.getItem(CLAVE); if (t) return JSON.parse(t); } catch (e) { if (memoria) return memoria; }
  const d = memoria || ejemplo(); graba(d); return d;
}
function graba(d) { memoria = d; try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (e) {} }
// Ocupan la fecha las confirmadas y los días que el dueño no alquila. Un pedido todavía no.
const ocupa = (d, a, b = a) => d.r.find(r => r.est !== "ped" && a <= r.b && b >= r.a);
const pedidos = (d, a, b = a) => d.r.filter(r => r.est === "ped" && a <= r.b && b >= r.a);

// ---------- calendario ----------
// celda(fecha) devuelve {c: clase, t: estado leído, x: html extra, no: deshabilitado}
function mesHTML(y, m, celda) {
  const f = new Date(y, m, 1, 12), hueco = (f.getDay() + 6) % 7, dias = new Date(y, m + 1, 0).getDate();
  let h = `<div class="mes"><h3>${mayus(MES[f.getMonth()])} ${f.getFullYear()}</h3><div class="grilla">` + ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"].map(x => `<span class="ds">${x}</span>`).join("");
  for (let i = 0; i < 42; i++) { // siempre 6 filas: cambiar de mes no mueve nada
    const n = i - hueco + 1;
    if (n < 1 || n > dias) { h += '<span class="vacia"></span>'; continue; }
    const s = iso(new Date(y, m, n, 12)), k = celda(s);
    h += `<button type="button" class="d ${k.c}" data-d="${s}" ${k.no ? "disabled" : ""} aria-label="${largo(s)}, ${k.t}"><b>${n}</b>${k.x || ""}</button>`;
  }
  return h + "</div></div>";
}
function pon(el, html) { // redibuja sin perder el foco ni mover la página
  const v = document.activeElement?.dataset?.d; el.innerHTML = html;
  if (v) el.querySelector(`[data-d="${v}"]`)?.focus({ preventScroll: true });
}

// ---------- WhatsApp ----------
function wa(tel) { // número argentino como lo escriba la gente -> 549 + área + número
  let t = String(tel || "").replace(/\D/g, "").replace(/^0+/, "");
  if (t.startsWith("54")) t = t.slice(2).replace(/^9/, "");
  t = t.replace(/^0/, "");
  if (t.length === 12) t = t.replace(/^(11|[23]\d{2}|[23]\d{3})15/, "$1");
  if (t.length === 10 && t.startsWith("15")) t = "11" + t.slice(2);
  return t.length === 10 ? "549" + t : null;
}

let reloj;
const cuenta = ms => { clearTimeout(reloj); reloj = setTimeout(() => $("#aviso").classList.remove("ver"), ms); };
function aviso(t, volver) {
  const e = $("#aviso"); e.innerHTML = `<span>${esc(t)}</span>` + (volver ? '<button type="button">Deshacer</button>' : "");
  if (volver) e.querySelector("button").onclick = () => { volver(); e.classList.remove("ver"); };
  e.classList.add("ver"); cuenta(volver ? 8000 : 4000);
}
