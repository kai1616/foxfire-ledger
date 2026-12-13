/* =====================================================================
   platform.js: what the game can learn about the player's device.

   Everything here stays on the player's computer. The browser can only
   see harmless things (time, time zone, OS, language) without asking.
   The one exception is the opt-in local weather in game.js, which sends
   a rounded location to Open-Meteo, and only after the player allows it.

   DESKTOP SEAM: if you later wrap the game in Electron, expose a
   `window.desktopBridge` object from a preload script with:
     getUsername(): Promise<string>    // the OS account name
     writeNote(name, text): Promise    // save a text file next to the game
   The browser version simply skips those features.
   ===================================================================== */

const Platform = {
  isDesktop: typeof window !== "undefined" && !!window.desktopBridge,

  async osUsername() {
    if (!this.isDesktop || !window.desktopBridge.getUsername) return null;
    try { return await window.desktopBridge.getUsername(); } catch (e) { return null; }
  },

  async writeNote(filename, text) {
    if (!this.isDesktop || !window.desktopBridge.writeNote) return false;
    try { await window.desktopBridge.writeNote(filename, text); return true; } catch (e) { return false; }
  },

  timezone() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "your time zone"; }
    catch (e) { return "your time zone"; }
  },

  device() {
    const ua = navigator.userAgent || "";
    if (/iPhone|iPad|iPod/.test(ua)) return "iOS";
    if (/Android/.test(ua)) return "Android";
    if (/Windows/.test(ua)) return "Windows";
    if (/Mac OS X|Macintosh/.test(ua)) return "macOS";
    if (/CrOS/.test(ua)) return "ChromeOS";
    if (/Linux/.test(ua)) return "Linux";
    return "an unknown device";
  },

  localTime() {
    return new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  },

  partOfDay() {
    const h = new Date().getHours();
    if (h < 5) return "night";
    if (h < 12) return "morning";
    if (h < 18) return "afternoon";
    if (h < 22) return "evening";
    return "night";
  },
};
