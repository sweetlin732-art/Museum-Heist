(function () {
  window.MuseumHeist = window.MuseumHeist || {};

  const OUTER_WALLS = [
    { x: 0, y: 0, w: 1280, h: 64 },
    { x: 0, y: 692, w: 1280, h: 28 },
    { x: 0, y: 0, w: 28, h: 720 },
    { x: 1252, y: 0, w: 28, h: 720 },
  ];

  const LEVELS = [
    {
      name: "THE MARBLE ATRIUM",
      playerStart: { x: 100, y: 600 },
      exit: { x: 1120, y: 112, w: 84, h: 68 },
      carpets: [
        { x: 160, y: 310, w: 960, h: 120, color: "#6b1f2c" },
        { x: 580, y: 120, w: 120, h: 480, color: "#6b1f2c" },
      ],
      walls: [
        ...OUTER_WALLS,
        // West gallery divider
        { x: 260, y: 180, w: 32, h: 250 },
        { x: 260, y: 520, w: 32, h: 172 },
        // Center display pillars
        { x: 470, y: 210, w: 90, h: 90 },
        { x: 720, y: 420, w: 90, h: 90 },
        // East wing alcove
        { x: 930, y: 64, w: 32, h: 210 },
        { x: 930, y: 420, w: 32, h: 180 },
      ],
      loot: [
        { id: "diamond_1", name: "Starlight Diamond", x: 640, y: 370, value: 1000, color: "#38bdf8" },
      ],
      consoles: [],
      lasers: [],
      cameras: [],
      guards: [
        {
          x: 640,
          y: 160,
          angle: 0,
          speed: 92,
          viewRange: 230,
          fov: 1.05,
          waypoints: [
            { x: 400, y: 160 },
            { x: 860, y: 160 },
            { x: 860, y: 580 },
            { x: 400, y: 580 },
          ],
        },
      ],
    },
    {
      name: "THE LASER GALLERY",
      playerStart: { x: 96, y: 370 },
      exit: { x: 1136, y: 336, w: 80, h: 80 },
      carpets: [
        { x: 80, y: 320, w: 1100, h: 110, color: "#1d3557" },
      ],
      walls: [
        ...OUTER_WALLS,
        { x: 220, y: 64, w: 30, h: 220 },
        { x: 220, y: 450, w: 30, h: 242 },
        { x: 470, y: 210, w: 30, h: 310 },
        { x: 760, y: 64, w: 30, h: 210 },
        { x: 760, y: 470, w: 30, h: 222 },
        { x: 990, y: 220, w: 30, h: 300 },
      ],
      loot: [
        { id: "chalice_1", name: "Golden Chalice", x: 350, y: 150, value: 1200, color: "#facc15" },
        { id: "emerald_1", name: "Emerald Scarab", x: 890, y: 590, value: 1500, color: "#34d399" },
      ],
      consoles: [
        { id: "con_1", x: 350, y: 590, targetGroup: "grid_a", label: "DISABLE LASERS" },
      ],
      lasers: [
        { x1: 500, y1: 230, x2: 760, y2: 230, period: 3.6, activeRatio: 0.6, phase: 0.0, group: "grid_a" },
        { x1: 500, y1: 375, x2: 760, y2: 375, period: 3.6, activeRatio: 0.6, phase: 1.8, group: "grid_a" },
        { x1: 500, y1: 500, x2: 760, y2: 500, period: 3.6, activeRatio: 0.6, phase: 0.9, group: "grid_a" },
        { x1: 1020, y1: 140, x2: 1252, y2: 140, period: 3.0, activeRatio: 0.55, phase: 0.5, group: "grid_a" },
      ],
      cameras: [],
      guards: [
        {
          x: 350,
          y: 260,
          angle: Math.PI / 2,
          speed: 100,
          viewRange: 220,
          fov: 1.0,
          waypoints: [
            { x: 350, y: 190 },
            { x: 350, y: 530 },
          ],
        },
        {
          x: 890,
          y: 200,
          angle: Math.PI / 2,
          speed: 112,
          viewRange: 240,
          fov: 1.05,
          waypoints: [
            { x: 890, y: 150 },
            { x: 890, y: 540 },
            { x: 630, y: 540 },
            { x: 630, y: 150 },
          ],
        },
      ],
    },
    {
      name: "THE CROWN VAULT",
      playerStart: { x: 104, y: 616 },
      exit: { x: 1128, y: 576, w: 86, h: 78 },
      carpets: [
        { x: 520, y: 240, w: 240, h: 240, color: "#4c1d3d" },
        { x: 80, y: 140, w: 1120, h: 80, color: "#3b1d2e" },
      ],
      walls: [
        ...OUTER_WALLS,
        // Entry cover
        { x: 240, y: 470, w: 30, h: 222 },
        { x: 240, y: 210, w: 30, h: 170 },
        // Central vault enclosure with 4 doorways
        { x: 480, y: 220, w: 110, h: 28 },
        { x: 690, y: 220, w: 110, h: 28 },
        { x: 480, y: 480, w: 110, h: 28 },
        { x: 690, y: 480, w: 110, h: 28 },
        { x: 480, y: 220, w: 28, h: 100 },
        { x: 772, y: 220, w: 28, h: 100 },
        { x: 480, y: 408, w: 28, h: 100 },
        { x: 772, y: 408, w: 28, h: 100 },
        // East wing pillars
        { x: 960, y: 260, w: 32, h: 180 },
        { x: 960, y: 520, w: 32, h: 172 },
      ],
      loot: [
        { id: "tiara_1", name: "Royal Sapphire", x: 140, y: 160, value: 1400, color: "#60a5fa" },
        { id: "crown_1", name: "Imperial Crown", x: 640, y: 364, value: 2500, color: "#facc15" },
        { id: "ruby_1", name: "Crimson Ruby", x: 1120, y: 160, value: 1600, color: "#fb7185" },
      ],
      consoles: [
        { id: "con_vault", x: 375, y: 605, targetGroup: "vault_grid", label: "OVERRIDE VAULT" },
      ],
      lasers: [
        { x1: 590, y1: 234, x2: 690, y2: 234, period: 3.2, activeRatio: 0.65, phase: 0.0, group: "vault_grid" },
        { x1: 590, y1: 494, x2: 690, y2: 494, period: 3.2, activeRatio: 0.65, phase: 1.6, group: "vault_grid" },
        { x1: 992, y1: 350, x2: 1252, y2: 350, period: 2.8, activeRatio: 0.55, phase: 0.8, group: "vault_grid" },
      ],
      cameras: [
        { x: 520, y: 100, baseAngle: Math.PI / 2, sweep: 0.85, speed: 0.85, viewRange: 250, fov: 0.62 },
        { x: 1210, y: 260, baseAngle: Math.PI, sweep: 0.7, speed: 0.95, viewRange: 240, fov: 0.58 },
      ],
      guards: [
        {
          x: 370,
          y: 160,
          angle: Math.PI / 2,
          speed: 108,
          viewRange: 230,
          fov: 1.0,
          waypoints: [
            { x: 370, y: 130 },
            { x: 370, y: 540 },
          ],
        },
        {
          x: 890,
          y: 140,
          angle: 0,
          speed: 118,
          viewRange: 240,
          fov: 1.05,
          waypoints: [
            { x: 890, y: 130 },
            { x: 1140, y: 130 },
            { x: 1140, y: 230 },
            { x: 890, y: 230 },
          ],
        },
        {
          x: 640,
          y: 610,
          angle: 0,
          speed: 102,
          viewRange: 225,
          fov: 1.0,
          waypoints: [
            { x: 420, y: 610 },
            { x: 880, y: 610 },
          ],
        },
      ],
    },
  ];

  window.MuseumHeist.LEVELS = LEVELS;
})();
