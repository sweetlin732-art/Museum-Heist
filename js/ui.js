(function () {
  window.MuseumHeist = window.MuseumHeist || {};

  class UIManager {
    constructor() {
      this.hud = document.getElementById("hud");
      this.controlsHint = document.getElementById("controlsHint");

      this.hudLevel = document.getElementById("hudLevel");
      this.hudLoot = document.getElementById("hudLoot");
      this.hudScore = document.getElementById("hudScore");
      this.hudFloorName = document.getElementById("hudFloorName");
      this.hudAlertBar = document.getElementById("hudAlertBar");
      this.hudStaminaBar = document.getElementById("hudStaminaBar");
      this.btnMute = document.getElementById("btnMute");

      this.overlayMenu = document.getElementById("overlayMenu");
      this.overlayPause = document.getElementById("overlayPause");
      this.overlayCaught = document.getElementById("overlayCaught");
      this.overlayLevelComplete = document.getElementById("overlayLevelComplete");
      this.overlayVictory = document.getElementById("overlayVictory");

      this.caughtReason = document.getElementById("caughtReason");
      this.levelCompleteTitle = document.getElementById("levelCompleteTitle");
      this.levelCompleteStats = document.getElementById("levelCompleteStats");
      this.victoryStats = document.getElementById("victoryStats");
    }

    setState(state) {
      this.overlayMenu.classList.toggle("hidden", state !== "menu");
      this.overlayPause.classList.toggle("hidden", state !== "paused");
      this.overlayCaught.classList.toggle("hidden", state !== "caught");
      this.overlayLevelComplete.classList.toggle("hidden", state !== "levelComplete");
      this.overlayVictory.classList.toggle("hidden", state !== "victory");

      const showHud = state === "playing" || state === "paused";
      this.hud.classList.toggle("hidden", !showHud);
      this.controlsHint.classList.toggle("hidden", state !== "playing");
    }

    updateHUD({ levelIndex, totalLevels, floorName, collected, totalLoot, score, alert, stamina }) {
      this.hudLevel.textContent = `${levelIndex + 1} / ${totalLevels}`;
      this.hudLoot.textContent = `${collected} / ${totalLoot}`;
      this.hudScore.textContent = score.toLocaleString();
      this.hudFloorName.textContent = floorName;
      this.hudAlertBar.style.width = `${Math.round(Math.max(0, Math.min(100, alert)))}%`;
      this.hudStaminaBar.style.width = `${Math.round(Math.max(0, Math.min(100, stamina)))}%`;
    }

    setMuted(muted) {
      this.btnMute.textContent = muted ? "🔇" : "🔊";
    }

    setCaughtReason(reason) {
      this.caughtReason.textContent = reason;
    }

    setLevelComplete(floorName, bonus, totalScore) {
      this.levelCompleteTitle.textContent = "CLEAN GETAWAY";
      this.levelCompleteStats.textContent =
        `${floorName} cleared! Time bonus: +${bonus.toLocaleString()} — Total score: ${totalScore.toLocaleString()}.`;
    }

    setVictory(totalScore, totalTime) {
      const secs = Math.max(1, Math.round(totalTime));
      this.victoryStats.textContent =
        `All 3 museum floors cleared in ${secs}s! Final score: ${totalScore.toLocaleString()}.`;
    }
  }

  window.MuseumHeist.UIManager = UIManager;
})();
