// Visual upgrades. Loaded after script.js, so it adds on without rewriting it.
(function () {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- 1. Slideshows: smooth changes and swiping ----------
  function setUpSlideshow(sectionId, imageId, prevId, nextId, list) {
    const section = document.getElementById(sectionId);
    const image = document.getElementById(imageId);
    const prev = document.getElementById(prevId);
    const next = document.getElementById(nextId);
    if (!section || !image || !prev || !next) return;
    const card = section.querySelector(".animal-card");

    // Download all the pictures shortly before the section is reached
    new IntersectionObserver((entries, observer) => {
      if (!entries[0].isIntersecting) return;
      list.forEach(item => { new Image().src = item.image; });
      observer.disconnect();
    }, { rootMargin: "600px" }).observe(section);

    // Hide the card until the new picture is ready, so text and image appear together
    let latest = 0;
    new MutationObserver(() => {
      const mine = ++latest;
      card.classList.add("is-loading");
      const show = () => { if (mine === latest) card.classList.remove("is-loading"); };
      image.decode().then(show, show);
    }).observe(image, { attributes: true, attributeFilter: ["src"] });

    // Swipe left for next, right for previous
    let startX = null, startY = null;
    card.addEventListener("touchstart", event => {
      startX = event.touches.length === 1 ? event.touches[0].clientX : null;
      startY = event.touches[0].clientY;
    }, { passive: true });
    card.addEventListener("touchend", event => {
      if (startX === null) return;
      const dx = event.changedTouches[0].clientX - startX;
      const dy = event.changedTouches[0].clientY - startY;
      startX = null;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      stopAuto(section);
      (dx < 0 ? next : prev).click();
    }, { passive: true });
  }

  const stopped = new Set();
  function stopAuto(section) { stopped.add(section.id); }

  setUpSlideshow("wildlife", "animalImage", "prevBtn", "nextBtn", animals);
  setUpSlideshow("plants", "plantImage", "plantPrevBtn", "plantNextBtn", plants);

  // ---------- 2. Auto-advance wildlife until the visitor takes over ----------
  const wildlife = document.getElementById("wildlife");
  const nextAnimal = document.getElementById("nextBtn");
  if (wildlife && nextAnimal && !calm) {
    let onScreen = false;
    let timer = null;

    function restart() {
      clearInterval(timer);
      if (!onScreen || document.hidden || stopped.has("wildlife")) return;
      timer = setInterval(() => {
        if (stopped.has("wildlife")) return clearInterval(timer);
        nextAnimal.click();
      }, 6000);
    }

    // A real click (arrow, dot, "Discover their story") turns auto-advance off
    wildlife.addEventListener("click", event => {
      if (event.isTrusted && event.target.closest("button")) stopAuto(wildlife);
    }, true);

    new IntersectionObserver(entries => {
      onScreen = entries[0].isIntersecting;
      restart();
    }, { threshold: 0.3 }).observe(wildlife.querySelector(".animal-card"));
    document.addEventListener("visibilitychange", restart);
  }

  // ---------- 3. Menu underline that follows the current section ----------
  const nav = document.getElementById("navLinks");
  if (nav) {
    const links = [...nav.querySelectorAll('a[href^="#"]')];
    const line = document.createElement("span");
    line.className = "nav-underline";
    nav.appendChild(line);

    function update() {
      const marker = window.innerHeight * 0.4;
      let current = null;
      // The last section whose top has passed the marker is the current one
      document.querySelectorAll("main > section[id]").forEach(section => {
        if (section.getBoundingClientRect().top <= marker) current = section.id;
      });
      let active = null;
      links.forEach(link => {
        const match = link.getAttribute("href") === "#" + current;
        link.classList.toggle("active", match);
        if (match) active = link;
      });
      line.style.opacity = active ? "1" : "0";
      if (active) {
        line.style.width = active.offsetWidth + "px";
        line.style.transform = "translateX(" + active.offsetLeft + "px)";
      }
    }

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("load", update);
    update();
  }

  // ---------- 4. Forest slider: leave room for the unused 0-10% ----------
  const forest = document.getElementById("forestInput");
  if (forest) {
    forest.min = 10;
    const track = document.createElement("div");
    track.className = "forest-track";
    track.title = "Forest cover cannot go below 10%";
    forest.before(track);
    track.appendChild(forest);
  }
})();
