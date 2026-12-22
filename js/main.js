(function () {
  const canvas = document.getElementById("gameCanvas");
  const audio = new window.MuseumHeist.AudioManager();
  const ui = new window.MuseumHeist.UIManager();
  const game = new window.MuseumHeist.Game(canvas, ui, audio);

  // Responsive scaling helper keeping 16:9 aspect ratio inside viewport
  function handleResize() {
    const shell = document.getElementById("game-shell");
    const maxW = window.innerWidth - 24;
    const maxH = window.innerHeight - 24;
    const scale = Math.min(maxW / 1280, maxH / 720);
    shell.style.width = `${Math.floor(1280 * scale)}px`;
    shell.style.height = `${Math.floor(720 * scale)}px`;
  }

  window.addEventListener("resize", handleResize);
  handleResize();

  // Keyboard input
  function setKey(e, isDown) {
    const code = e.code;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
      e.preventDefault();
    }

    if (isDown) audio.unlock();

    switch (code) {
      case "KeyW":
      case "ArrowUp":
        game.input.up = isDown;
        break;
      case "KeyS":
      case "ArrowDown":
        game.input.down = isDown;
        break;
      case "KeyA":
      case "ArrowLeft":
        game.input.left = isDown;
        break;
      case "KeyD":
      case "ArrowRight":
        game.input.right = isDown;
        break;
      case "ShiftLeft":
      case "ShiftRight":
        game.input.sprint = isDown;
        break;
      case "KeyC":
      case "ControlLeft":
      case "ControlRight":
        game.input.sneak = isDown;
        break;
      case "KeyE":
        if (isDown) game.input.interact = true;
        break;
      case "KeyR":
        if (isDown && game.state === "playing") game.restartLevel();
        break;
      case "KeyP":
      case "Escape":
        if (isDown) game.togglePause();
        break;
      case "KeyM":
        if (isDown) ui.setMuted(audio.toggleMute());
        break;
      default:
        break;
    }
  }

  window.addEventListener("keydown", (e) => setKey(e, true));
  window.addEventListener("keyup", (e) => setKey(e, false));

  // Clear stuck inputs when window loses focus
  window.addEventListener("blur", () => {
    game.input.up = false;
    game.input.down = false;
    game.input.left = false;
    game.input.right = false;
    game.input.sprint = false;
    game.input.sneak = false;
  });

  // UI Button bindings
  document.getElementById("btnStart").addEventListener("click", () => game.startNewGame());
  document.getElementById("btnResume").addEventListener("click", () => game.togglePause());
  document.getElementById("btnRestartPause").addEventListener("click", () => game.restartLevel());
  document.getElementById("btnMenuPause").addEventListener("click", () => game.goToMenu());
  document.getElementById("btnRetry").addEventListener("click", () => game.restartLevel());
  document.getElementById("btnMenuCaught").addEventListener("click", () => game.goToMenu());
  document.getElementById("btnNextLevel").addEventListener("click", () => game.nextLevel());
  document.getElementById("btnMenuLevel").addEventListener("click", () => game.goToMenu());
  document.getElementById("btnPlayAgain").addEventListener("click", () => game.startNewGame());
  document.getElementById("btnMenuVictory").addEventListener("click", () => game.goToMenu());

  document.getElementById("btnPause").addEventListener("click", () => game.togglePause());
  document.getElementById("btnMute").addEventListener("click", () => {
    audio.unlock();
    ui.setMuted(audio.toggleMute());
  });

  // Start the game loop
  game.start();
})();
