/* Resolution adaptee a l'appareil : baisse seulement si l'image saccade vraiment, et remonte ensuite. */
export class Qualite {
  constructor(leger, appliquer) { this.leger = leger; this.appliquer = appliquer; this.portee = 1; this.vive = !leger; this.temps = []; this.bons = 0; this.plafond = Infinity; this.essai = 0; let m = "auto"; try { m = localStorage.getItem("ripose-nettete") || m; } catch { /* stockage indisponible */ } this.mode = m; this.bornes(); this.ratio = Math.min(this.max, Math.max(this.min, this.mode === "nette" ? this.max : devicePixelRatio)); if (m === "fluide") this.fluide(); }
  bornes() { const d = devicePixelRatio, px = innerWidth * innerHeight, lim = Math.sqrt((this.leger ? 3.4e6 : 9e6) / px); this.min = Math.min(d, this.leger ? 1.3 : d >= 1.75 ? 1.35 : 1); this.max = Math.max(this.min, Math.min(lim, this.leger ? Math.min(d, 2.4) : d < 1.75 ? 1.5 * d : Math.min(d, 2.5))); }
  fluide() { this.ratio = this.min; this.vive = false; this.portee = .7; }
  choisir(m) { this.mode = m; try { localStorage.setItem("ripose-nettete", m); } catch { /* stockage indisponible */ } this.plafond = Infinity; this.portee = 1; this.vive = !this.leger; this.bornes(); this.ratio = m === "nette" ? this.max : Math.min(this.max, Math.max(this.min, devicePixelRatio)); if (m === "fluide") this.fluide(); this.temps = []; this.bons = 0; this.appliquer(); }
  redimensionner() { this.bornes(); this.ratio = Math.min(this.max, Math.max(this.min, this.ratio)); }
  /* ms : duree de l'image ; occupe : un quartier se construit, la mesure ne compte pas */
  image(ms, occupe) {
    if (this.mode !== "auto" || occupe || ms > 1000 || ms <= 0) { if (occupe) this.temps.length = 0; return; }
    this.temps.push(ms); if (this.temps.length < 50) return; const l = this.temps.sort((a, b) => a - b), p = l[35]; this.temps = []; if (this.essai) this.essai--;
    if (p > 23) { this.bons = 0; if (this.essai) this.plafond = this.ratio / 1.12; if (this.vive && p > 27) this.vive = false; else if (this.ratio > this.min + .01) this.ratio = Math.max(this.min, this.ratio / (p > 40 ? 1.4 : 1.15)); else if (this.vive) this.vive = false; else if (this.portee > .55) this.portee -= .15; else return; this.appliquer(); }
    else if (p < 18.5 && ++this.bons >= 4) { this.bons = 0; const haut = Math.min(this.max, this.plafond); if (this.portee < 1) this.portee = Math.min(1, this.portee + .15); else if (this.ratio < haut - .02) this.ratio = Math.min(haut, this.ratio * 1.12); else return; this.essai = 4; this.appliquer(); }
  }
}
