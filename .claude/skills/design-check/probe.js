// Paste into the browser JavaScript tool on any page. Returns the theme values we compare.
(() => {
  const pick = (el) => {
    if (!el) return null;
    const c = getComputedStyle(el);
    return {
      font: c.fontFamily, size: c.fontSize, weight: c.fontWeight, lineHeight: c.lineHeight,
      letterSpacing: c.letterSpacing, transform: c.textTransform, color: c.color,
      bg: c.backgroundColor, border: c.border, radius: c.borderRadius, shadow: c.boxShadow,
      padding: c.padding,
    };
  };
  const vars = {};
  for (const sheet of document.styleSheets) {
    try {
      for (const rule of sheet.cssRules) {
        if (rule.selectorText && rule.selectorText.startsWith(":root")) {
          for (const p of rule.style) if (p.startsWith("--") && !p.startsWith("--tw")) vars[p] = rule.style.getPropertyValue(p).trim();
        }
      }
    } catch {}
  }
  const buttons = [...document.querySelectorAll("button, a[role=button], a.button")]
    .filter((b) => b.offsetParent && b.innerText.trim())
    .slice(0, 6)
    .map((b) => ({ text: b.innerText.trim().slice(0, 24), ...pick(b) }));
  const gradients = [...document.querySelectorAll("*")].filter((e) => getComputedStyle(e).backgroundImage.includes("gradient")).length;
  return {
    url: location.href,
    vars,
    body: pick(document.body),
    h1: pick(document.querySelector("h1")),
    h2: pick(document.querySelector("h2")),
    p: pick(document.querySelector("main p")),
    buttons,
    elementsWithGradient: gradients,
  };
})();
