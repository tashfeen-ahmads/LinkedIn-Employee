/*
 * A small fireworks engine, drawn on one canvas.
 *
 * Shells climb, burst and fall with drag and gravity. Five kinds of burst, as
 * at a real display: the round peony, the long-tailed chrysanthemum, the ring,
 * the slow gold willow and the crackling palm. Trails are the last few places
 * each spark has been, redrawn on a clear canvas every frame, so the canvas
 * stays transparent and the page's own night sky shows through.
 *
 * Nothing here knows about React or the calendar; `new-year.tsx` decides when
 * it runs.
 */

export interface SkyColours {
  gold: string;
  goldSoft: string;
  violet: string;
  cyan: string;
  magenta: string;
  white: string;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  drag: number;
  fall: number;
  size: number;
  colour: string;
  twinkle: boolean;
  trail: number[];
  tail: number;
  /** A point of the year's numerals this spark flies to and holds. */
  home?: { x: number; y: number; hold: number };
}

interface Shell {
  x: number;
  y: number;
  vy: number;
  top: number;
  colour: string;
  kind: Kind;
  trail: number[];
}

interface Flash {
  x: number;
  y: number;
  age: number;
  size: number;
  colour: string;
}

const KINDS = ["peony", "chrysanthemum", "ring", "willow", "palm"] as const;
type Kind = (typeof KINDS)[number];

export interface SkyOptions {
  colours: SkyColours;
  /** Seconds between launches, on average. */
  every: number;
  /** 0 to 1: how many sparks a burst gets. Lower on phones. */
  density: number;
  /** The stretches of sky shells may burst in, as fractions of the canvas width. */
  zones: ReadonlyArray<readonly [number, number]>;
  /** The year to write in sparks, and where its middle sits. */
  numerals?: { text: string; x: number; y: number; size: number };
}

const TAU = Math.PI * 2;
const between = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;

export class FireworkSky {
  private sparks: Spark[] = [];
  private shells: Shell[] = [];
  private flashes: Flash[] = [];
  private width = 0;
  private height = 0;
  private ratio = 1;
  private frame = 0;
  private last = 0;
  private wait = 0.2;
  private untilNumerals = 1.4;
  private readonly ctx: CanvasRenderingContext2D;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly options: SkyOptions,
  ) {
    this.ctx = canvas.getContext("2d")!;
    this.resize();
  }

  resize() {
    const box = this.canvas.getBoundingClientRect();
    // Past 1.5 the extra pixels cost frames and nobody can see them in a spark.
    this.ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    this.width = box.width;
    this.height = box.height;
    this.canvas.width = Math.round(box.width * this.ratio);
    this.canvas.height = Math.round(box.height * this.ratio);
  }

  start() {
    if (this.frame) return;
    this.last = performance.now();
    const loop = (now: number) => {
      // A tab left in the background comes back to one step, not a pile of them.
      const dt = Math.min((now - this.last) / 1000, 0.04);
      this.last = now;
      this.step(dt);
      this.draw();
      this.frame = requestAnimationFrame(loop);
    };
    this.frame = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  /** One still sky, for somebody who asked their system for less motion. */
  still() {
    const { zones } = this.options;
    [0.34, 0.2, 0.42].forEach((height, i) => {
      const [from, to] = zones[i % zones.length]!;
      this.burst((from + (to - from) * (0.2 + i * 0.3)) * this.width, this.height * height, KINDS[i]!);
    });
    if (this.options.numerals) this.writeYear();
    for (let i = 0; i < 26; i += 1) this.step(0.028, true);
    for (const spark of this.sparks) if (spark.home) Object.assign(spark, { x: spark.home.x, y: spark.home.y, trail: [] });
    this.flashes = [];
    this.draw();
  }

  /** Several shells close together, for midnight. */
  finale() {
    for (let i = 0; i < 7; i += 1) this.launch(i * 0.12);
    this.untilNumerals = 0.6;
  }

  private launch(delay = 0) {
    const [from, to] = pick(this.options.zones);
    const top = between(0.12, 0.46) * this.height;
    const rise = this.height + 10 - top;
    this.shells.push({
      x: between(from, to) * this.width,
      // A later shell simply starts further down.
      y: this.height + 10 + delay * 420,
      vy: -Math.sqrt(2 * 150 * rise) * 1.08,
      top,
      colour: this.options.colours.goldSoft,
      kind: pick(KINDS),
      trail: [],
    });
  }

  private burst(x: number, y: number, kind: Kind) {
    const { colours, density } = this.options;
    const scale = Math.min(1, Math.max(0.55, this.height / 560));
    const main = kind === "willow" ? colours.gold : pick([colours.gold, colours.violet, colours.cyan, colours.magenta]);
    const second = pick([colours.white, colours.goldSoft, colours.cyan]);
    const count = Math.round({ peony: 84, chrysanthemum: 72, ring: 46, willow: 64, palm: 26 }[kind] * density);
    const tilt = between(0.45, 1);
    const turn = between(0, TAU);

    this.flashes.push({ x, y, age: 0, size: 130 * scale, colour: main });
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * TAU + between(-0.05, 0.05);
      // A sphere seen from the side: speeds spread from the middle outward.
      const reach =
        kind === "ring" ? 1 : kind === "palm" ? between(0.8, 1.05) : Math.sqrt(1 - Math.pow(between(-1, 1), 2)) * between(0.86, 1.08);
      const speed = { peony: 250, chrysanthemum: 270, ring: 215, willow: 185, palm: 240 }[kind] * scale * reach;
      let vx = Math.cos(angle) * speed;
      let vy = Math.sin(angle) * speed;
      if (kind === "ring") {
        const flat = vy * tilt;
        vx = Math.cos(turn) * vx - Math.sin(turn) * flat;
        vy = Math.sin(turn) * Math.cos(angle) * speed + Math.cos(turn) * flat;
      }
      this.sparks.push({
        x,
        y,
        vx,
        vy,
        age: 0,
        life: { peony: 1.5, chrysanthemum: 1.9, ring: 1.4, willow: 2.9, palm: 2.1 }[kind] * between(0.8, 1.12),
        drag: kind === "willow" ? 1.5 : 1.75,
        fall: kind === "willow" ? 62 : 46,
        size: kind === "palm" ? 2.3 : between(1.3, 2.1),
        colour: kind !== "willow" && i % 4 === 0 ? second : main,
        twinkle: kind === "willow" || kind === "palm" || Math.random() < 0.25,
        trail: [],
        tail: { peony: 5, chrysanthemum: 11, ring: 4, willow: 15, palm: 13 }[kind],
      });
    }
  }

  /** The year, sampled from real type and flown to by one spark a point. */
  private writeYear() {
    const spec = this.options.numerals;
    if (!spec) return;
    const size = Math.min(spec.size * this.height, this.width * 0.34);
    const probe = document.createElement("canvas");
    probe.width = Math.ceil(size * 3);
    probe.height = Math.ceil(size * 1.2);
    const pen = probe.getContext("2d", { willReadFrequently: true });
    if (!pen) return;
    pen.font = `700 ${size}px ${getComputedStyle(this.canvas).fontFamily}`;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.fillText(spec.text, probe.width / 2, probe.height / 2);
    const data = pen.getImageData(0, 0, probe.width, probe.height).data;
    const gap = Math.max(4, size / 21);
    const cx = spec.x * this.width;
    const cy = spec.y * this.height;
    this.flashes.push({ x: cx, y: cy, age: 0, size: size * 1.5, colour: this.options.colours.gold });
    for (let y = 0; y < probe.height; y += gap) {
      for (let x = 0; x < probe.width; x += gap) {
        if (data[(Math.floor(y) * probe.width + Math.floor(x)) * 4 + 3]! < 128) continue;
        const angle = between(0, TAU);
        const push = between(60, 260);
        this.sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * push,
          vy: Math.sin(angle) * push,
          age: 0,
          life: between(6.6, 7.8),
          drag: 1.6,
          fall: 42,
          size: Math.max(1.2, gap * 0.29),
          colour: Math.random() < 0.72 ? this.options.colours.gold : this.options.colours.goldSoft,
          twinkle: true,
          trail: [],
          tail: 4,
          home: { x: cx - probe.width / 2 + x, y: cy - probe.height / 2 + y, hold: between(5.2, 5.9) },
        });
      }
    }
  }

  private step(dt: number, quiet = false) {
    if (!quiet) {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.launch();
        if (Math.random() < 0.28) this.launch(0.35);
        this.wait = this.options.every * between(0.6, 1.4);
      }
      if (this.options.numerals) {
        this.untilNumerals -= dt;
        if (this.untilNumerals <= 0) {
          this.writeYear();
          this.untilNumerals = 13;
        }
      }
    }

    this.shells = this.shells.filter((shell) => {
      shell.trail.push(shell.x, shell.y);
      if (shell.trail.length > 18) shell.trail.splice(0, 2);
      shell.vy += 150 * dt;
      shell.y += shell.vy * dt;
      shell.x += Math.sin(shell.y / 22) * 8 * dt;
      if (shell.y > shell.top && shell.vy < -24) return true;
      this.burst(shell.x, shell.y, shell.kind);
      return false;
    });

    for (const spark of this.sparks) {
      spark.age += dt;
      spark.trail.push(spark.x, spark.y);
      if (spark.trail.length > spark.tail * 2) spark.trail.splice(0, 2);
      const home = spark.home;
      if (home && spark.age > 0.35 && spark.age < home.hold) {
        // Drawn home by a damped spring, then resting there.
        spark.vx += ((home.x - spark.x) * 34 - spark.vx * 9) * dt;
        spark.vy += ((home.y - spark.y) * 34 - spark.vy * 9) * dt;
      } else {
        const slow = Math.exp(-spark.drag * dt);
        spark.vx *= slow;
        spark.vy = spark.vy * slow + spark.fall * dt;
      }
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
    }
    this.sparks = this.sparks.filter((spark) => spark.age < spark.life);
    for (const flash of this.flashes) flash.age += dt;
    this.flashes = this.flashes.filter((flash) => flash.age < 0.55);
  }

  private line(trail: number[], x: number, y: number, colour: string, width: number, alpha: number) {
    const { ctx } = this;
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    const points = trail.length / 2;
    // Two passes: the whole tail faint, its newer half brighter.
    for (const [from, strength] of [[0, 0.35], [Math.floor(points / 2), 0.8]] as const) {
      if (from >= points) continue;
      ctx.globalAlpha = alpha * strength;
      ctx.beginPath();
      ctx.moveTo(trail[from * 2]!, trail[from * 2 + 1]!);
      for (let i = from + 1; i < points; i += 1) ctx.lineTo(trail[i * 2]!, trail[i * 2 + 1]!);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }

  private draw() {
    const { ctx } = this;
    ctx.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";

    for (const flash of this.flashes) {
      const left = 1 - flash.age / 0.55;
      const glow = ctx.createRadialGradient(flash.x, flash.y, 0, flash.x, flash.y, flash.size);
      glow.addColorStop(0, flash.colour);
      glow.addColorStop(1, "transparent");
      // Soft on purpose: a glow in the sky, never a flash across the page.
      ctx.globalAlpha = 0.26 * left * left;
      ctx.fillStyle = glow;
      ctx.fillRect(flash.x - flash.size, flash.y - flash.size, flash.size * 2, flash.size * 2);
    }

    for (const shell of this.shells) this.line(shell.trail, shell.x, shell.y, shell.colour, 1.6, 0.8);

    for (const spark of this.sparks) {
      const left = 1 - spark.age / spark.life;
      let alpha = Math.min(1, left * 1.7);
      if (spark.twinkle && (left < 0.6 || spark.home)) alpha *= 0.68 + 0.32 * Math.sin(spark.age * 17 + spark.size * 40);
      if (alpha <= 0.02) continue;
      this.line(spark.trail, spark.x, spark.y, spark.colour, spark.size * 0.85, alpha);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = spark.colour;
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, spark.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }
}
