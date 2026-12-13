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

    addSlideTransition(section, card, image, prev, next, list.length);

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

  // Sliding change: the text panel sweeps over the old picture and the
  // new picture follows it in, uncovering the new text behind it
  function addSlideTransition(section, card, image, prev, next, total) {
    const wrapper = image.parentElement;
    const content = card.querySelector(".animal-content");
    const number = () => parseInt(content.querySelector(".animal-number").textContent, 10);
    let layer = null;
    let before = null;

    function clear() {
      if (layer) layer.remove();
      layer = null;
    }

    // Copy a part of the card, placed exactly on top of the original
    function copy(element) {
      const clone = element.cloneNode(true);
      clone.removeAttribute("id");
      clone.querySelectorAll("[id]").forEach(child => child.removeAttribute("id"));
      Object.assign(clone.style, {
        left: element.offsetLeft + "px",
        top: element.offsetTop + "px",
        width: element.offsetWidth + "px",
        height: element.offsetHeight + "px"
      });
      clone.classList.add("slide-piece");
      return clone;
    }

    // Runs before script.js changes the card, so the old entry can be saved
    section.addEventListener("click", event => {
      const button = event.target.closest("button");
      const changes = button && (button === prev || button === next || button.closest(".carousel-dots"));
      if (!changes || calm) return;
      clear();
      before = { number: number(), image: copy(wrapper), text: copy(content) };
    }, true);

    // Runs right after the card has changed
    new MutationObserver(() => {
      if (!before) return;
      const old = before;
      before = null;
      const now = number();
      if (now === old.number) return;

      // Going back slides the other way
      const forward = now === old.number % total + 1 ||
        (old.number !== now % total + 1 && now > old.number);
      const sideBySide = content.offsetLeft > wrapper.offsetLeft;
      const distance = (forward ? 1 : -1) * card.clientWidth;

      const incoming = copy(wrapper);
      incoming.style.transform = "translateX(" + distance + "px)";

      const mine = document.createElement("div");
      mine.className = "slide-layer";
      const background = getComputedStyle(card).backgroundColor;
      mine.append(old.image);
      // Phones stack picture above text, so only the picture slides there
      if (sideBySide) mine.append(old.text);
      mine.append(incoming);

      // Going back, the new text rides in together with its picture
      let newText = null;
      if (sideBySide && !forward) {
        newText = copy(content);
        newText.style.transform = "translateX(" + distance + "px)";
        mine.append(newText);
      }
      [old.text, newText].forEach(panel => { if (panel) panel.style.background = background; });
      card.appendChild(mine);
      layer = mine;

      const play = () => {
        if (layer !== mine) return;
        const timing = { duration: 850, easing: "cubic-bezier(0.65, 0, 0.35, 1)", fill: "forwards" };
        const moveOut = [{ transform: "translateX(0)" }, { transform: "translateX(" + -distance + "px)" }];
        const moveIn = [{ transform: "translateX(" + distance + "px)" }, { transform: "translateX(0)" }];
        // Forward: only the white panel moves, sweeping over the old picture.
        // Back: the whole old entry is pushed out the other way.
        if (sideBySide) old.text.animate(moveOut, timing);
        if (!sideBySide || !forward) old.image.animate(moveOut, timing);
        if (newText) newText.animate(moveIn, timing);
        incoming.animate(moveIn, timing)
          .onfinish = () => { if (layer === mine) clear(); };

        // Fade in the new text
        [...(newText || content).children].forEach(child => {
          child.animate(
            [{ opacity: 0 }, { opacity: 1 }],
            { duration: 500, delay: sideBySide && !newText ? 450 : 200, fill: "backwards" }
          );
        });
      };
      image.decode().then(play, play);
    }).observe(image, { attributes: true, attributeFilter: ["src"] });
  }

  const stopped = new Set();
  function stopAuto(section) { stopped.add(section.id); }

  setUpSlideshow("wildlife", "animalImage", "prevBtn", "nextBtn", animals);
  setUpSlideshow("plants", "plantImage", "plantPrevBtn", "plantNextBtn", plants);

  // ---------- 2. Auto-advance each slideshow until the visitor takes over ----------
  function autoAdvance(sectionId, nextId) {
    const section = document.getElementById(sectionId);
    const next = document.getElementById(nextId);
    if (!section || !next || calm) return;
    let onScreen = false;
    let timer = null;

    function restart() {
      clearInterval(timer);
      if (!onScreen || document.hidden || stopped.has(sectionId)) return;
      timer = setInterval(() => {
        if (stopped.has(sectionId)) return clearInterval(timer);
        next.click();
      }, 6000);
    }

    // A real click (arrow, dot, "Discover their story") turns auto-advance off
    section.addEventListener("click", event => {
      if (event.isTrusted && event.target.closest("button")) stopAuto(section);
    }, true);

    new IntersectionObserver(entries => {
      onScreen = entries[0].isIntersecting;
      restart();
    }, { threshold: 0.3 }).observe(section.querySelector(".animal-card"));
    document.addEventListener("visibilitychange", restart);
  }

  autoAdvance("wildlife", "nextBtn");
  autoAdvance("plants", "plantNextBtn");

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

  // ---------- 5. Reveal parts of the page as the visitor scrolls ----------
  if (!calm) {
    const parts = document.querySelectorAll(
      ".section-heading, .animal-card, .wv-map-heading, .mission-section > div, " +
      ".simulator-container > div, .action-section > *, .footer-content"
    );
    const revealer = new IntersectionObserver(entries => {
      let order = 0;
      entries.forEach(entry => {
        const passed = entry.boundingClientRect.bottom < 0;
        if (!entry.isIntersecting && !passed) return;
        revealer.unobserve(entry.target);
        entry.target.style.opacity = "";
        if (passed) return;
        // Parts that appear together follow one another slightly
        entry.target.animate(
          [{ opacity: 0, translate: "0 40px" }, { opacity: 1, translate: "0 0" }],
          { duration: 700, delay: order++ * 120, easing: "ease-out", fill: "backwards" }
        );
      });
    }, { rootMargin: "0px 0px -8% 0px" });

    parts.forEach(part => {
      part.style.opacity = "0";
      revealer.observe(part);
    });
  }

  // ---------- 6. Back-to-top button ----------
  const topButton = document.createElement("button");
  topButton.type = "button";
  topButton.className = "back-to-top";
  topButton.textContent = "\u2191";
  topButton.setAttribute("aria-label", "Back to top");
  document.body.appendChild(topButton);

  topButton.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: calm ? "instant" : "smooth" });
  });
  function toggleTopButton() {
    topButton.classList.toggle("is-shown", window.scrollY > 600);
  }
  window.addEventListener("scroll", toggleTopButton, { passive: true });
  toggleTopButton();

  // ---------- 7. Map side panel: tabs, scrolling list and fade-in ----------
  const list = document.getElementById("wvAreaSpeciesList");
  if (list) {
    let chosen = "wildlife"; // remembered while moving between islands

    function fadeIn(element, delay) {
      if (calm) return;
      element.animate(
        [{ opacity: 0, translate: "0 10px" }, { opacity: 1, translate: "0 0" }],
        { duration: 400, delay: delay, easing: "ease-out", fill: "backwards" }
      );
    }

    // One symbol per species. Anything not listed keeps the default symbol.
    const emojis = {
      "Visayan Hornbill": "🐦",
      "Dulungan (Rufous-headed Hornbill)": "🐦",
      "Negros Bleeding-heart Dove": "🕊️",
      "Visayan Spotted Deer": "🦌",
      "Visayan Warty Pig": "🐗",
      "Panay Monitor Lizard / Mabitang": "🦎",
      "Philippine Tarsier": "🐒",
      "Irrawaddy Dolphin": "🐬",
      "Hawksbill Sea Turtle": "🐢",
      "Rafflesia speciosa": "🌺",
      "Begonia": "🌸",
      "Banana Bush": "🌼",
      "Philippine Ground Orchid": "🌸",
      "Wallis Giant Orchid": "🌸",
      "Cebu Cinnamon": "🌳",
      "Narra": "🌳",
      "Katmon": "🌳",
      "Gapas-gapas": "🌳"
    };

    // map.js builds one long list; sort it into two tabs
    function organise() {
      const groups = {};
      let key = null;
      [...list.children].forEach(child => {
        if (child.classList.contains("wv-list-heading")) {
          key = child.textContent.includes("PLANT") ? "plants" : "wildlife";
          groups[key] = [];
          child.remove();
        } else if (child.classList.contains("wv-species-item") && key) {
          groups[key].push(child);
          child.remove();
        }
      });

      Object.values(groups).flat().forEach(card => {
        const emoji = emojis[card.querySelector("strong").textContent];
        if (emoji) card.querySelector(".wv-species-emoji").textContent = emoji;
      });

      // The habitat label goes above the tabs so it does not look like an empty section
      const tag = list.querySelector(".wv-map-tag");
      if (tag) list.prepend(tag);

      const keys = Object.keys(groups);
      if (keys.length) {
        const tabs = document.createElement("div");
        tabs.className = "wv-tabs";
        const box = document.createElement("div");
        box.className = "wv-scroll";

        const show = which => {
          [...tabs.children].forEach(tab =>
            tab.setAttribute("aria-pressed", String(tab.dataset.key === which)));
          box.replaceChildren(...groups[which]);
          box.scrollTop = 0;
          groups[which].forEach((card, i) => fadeIn(card, Math.min(i, 5) * 60));
        };

        keys.forEach(name => {
          const tab = document.createElement("button");
          tab.type = "button";
          tab.dataset.key = name;
          tab.textContent =
            (name === "plants" ? "Native plants" : "Wildlife") + " (" + groups[name].length + ")";
          tab.addEventListener("click", () => { chosen = name; show(name); });
          tabs.appendChild(tab);
        });

        list.append(tabs, box);
        show(groups[chosen] ? chosen : keys[0]);
      }

      fadeIn(document.getElementById("wvAreaName"), 0);
      fadeIn(document.getElementById("wvAreaDescription"), 60);
      if (tag) fadeIn(tag, 100);

      // Tells the map to redraw in case its height changed
      window.dispatchEvent(new Event("resize"));
    }

    const watcher = new MutationObserver(() => {
      watcher.disconnect();
      organise();
      watcher.observe(list, { childList: true });
    });
    watcher.observe(list, { childList: true });

    // The "Wildlife" and "Flora" filter buttons also pick the matching tab
    document.querySelectorAll(".wv-filter-btn").forEach(button => {
      button.addEventListener("click", () => {
        const label = button.textContent.trim();
        const name = label === "Flora" ? "plants" : label === "Wildlife" ? "wildlife" : null;
        if (!name) return;
        chosen = name;
        const tab = list.querySelector('.wv-tabs [data-key="' + name + '"]');
        if (tab) tab.click();
      });
    });
  }
})();
