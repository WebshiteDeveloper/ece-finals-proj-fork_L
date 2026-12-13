// Opening page: fade and zoom out before going to the homepage
(function () {
  const button = document.querySelector(".enter-button");
  const landing = document.querySelector(".landing");
  if (!button || !landing) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let animation = null;

  button.addEventListener("click", event => {
    // Let "open in new tab" clicks work as usual
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    if (animation) return;

    // Deep green behind the fading page; the homepage starts from the same colour
    document.documentElement.style.background = "#172c22";
    document.body.style.background = "#172c22";
    animation = landing.animate(
      [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(1.08)" }],
      { duration: 700, easing: "ease-in", fill: "forwards" }
    );
    animation.onfinish = () => { window.location.href = button.href; };
  });

  // Undo the fade if the visitor comes back with the Back button
  window.addEventListener("pageshow", () => {
    if (!animation) return;
    animation.cancel();
    animation = null;
    document.documentElement.style.background = "";
    document.body.style.background = "";
  });
})();
