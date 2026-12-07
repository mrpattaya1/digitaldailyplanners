// Applies the saved/OS color theme before first paint (external file keeps CSP strict).
try {
  var t = localStorage.getItem("ddp:theme");
  if (t === "dark" || (!t && window.matchMedia("(prefers-color-scheme: dark)").matches)) document.documentElement.classList.add("dark");
} catch (e) {}
