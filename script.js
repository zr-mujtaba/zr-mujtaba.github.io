const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/* 1. The dots in the chart */
$$(".dots").forEach((box) => {
  for (let i = 0; i < 50; i++) {
    const dot = document.createElement("i");
    if (i < box.dataset.on) dot.className = "on";
    dot.style.transitionDelay = i * 18 + "ms";
    box.append(dot);
  }
});

/* 2. Every section moves in when you scroll to it, and again when you come back */
["#work .shots figure", ".path li", ".skills span", ".links li", ".form-card .field, .form-card .button.wide", ".log code"].forEach((group) => {
  $$(group).forEach((el, i) => { el.classList.add("step"); el.style.setProperty("--n", i); });
});
const seen = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.intersectionRatio >= 0.12) entry.target.classList.add("in");
    else if (!entry.isIntersecting) entry.target.classList.remove("in"); // Fully off the screen: Ready to play again
  });
}, { threshold: [0, 0.12] });
$$(".reveal, .chart").forEach((el) => seen.observe(el));

/* 3. The menu shows which section you are in */
const menu = $$("nav a");
const spy = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    const link = menu.find((a) => a.hash === "#" + entry.target.id);
    if (!link) return;
    if (entry.isIntersecting) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  });
}, { rootMargin: "-45% 0px -54% 0px" });
$$("main > section").forEach((section) => spy.observe(section));

/* The menu is see-through on the brown first screen */
const hero = $("#home");
/* The boring pile: Each slip moves from its messy place to the tidy list */
const pile = $("#pile");
const slips = $$(".slips li");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const canPin = () => !calm && innerHeight >= 600;
const slipStart = slips.map((slip) => ({ x: +slip.style.getPropertyValue("--x"), r: parseFloat(slip.style.getPropertyValue("--r")) }));
let target = 0; // Where the scroll is, from 0 to 1
let shown = 0; // Where the slips are. They glide to the target, so mouse wheel steps look smooth
let waiting = false;

function draw() {
  waiting = false;
  shown += (target - shown) * 0.22;
  if (Math.abs(target - shown) < 0.001) shown = target;
  const small = innerWidth < 760;
  let done = 0;
  slips.forEach((slip, i) => {
    const t = Math.min(1, Math.max(0, (shown - 0.03 - i * 0.11) / 0.25)); // One after another
    const m = (1 - t) ** 2;
    slip.style.transform = `translate(${slipStart[i].x * (small ? 0.3 : 0.6) * m}px, ${(2.5 - i) * (small ? 42 : 54) * m}px) rotate(${slipStart[i].r * m}deg)`;
    slip.classList.toggle("done", t === 1);
    done += t === 1;
  });
  $("#count").textContent = done;
  if (shown !== target) next();
}
function next() {
  if (!waiting) { waiting = true; requestAnimationFrame(draw); } // At most once per frame
}

new IntersectionObserver(([entry]) => {
  document.documentElement.classList.toggle("at-top", entry.isIntersecting);
}, { rootMargin: "-70px 0px 0px 0px" }).observe(hero);

function onScroll() {
  if (!pile.classList.contains("live")) return;
  const box = pile.getBoundingClientRect();
  const p = Math.min(1, Math.max(0, -box.top / (box.height - innerHeight)));
  if (p !== target) { target = p; next(); }
}

function setUp() {
  const live = canPin();
  pile.classList.toggle("live", live);
  if (live) { onScroll(); next(); return; }
  slips.forEach((slip) => (slip.style.transform = ""));
  $("#count").textContent = slips.length;
}
let lastWidth = 0;
addEventListener("resize", () => { if (innerWidth !== lastWidth) { lastWidth = innerWidth; setUp(); placeTasks(); } });
addEventListener("scroll", onScroll, { passive: true });
setUp();

/* The first screen: Tasks fly around me, go behind my back and come out done */
const person = $(".person");
const ICONS = ["mail", "camera", "chart", "chat", "file"];
const ROUND = 9000; // One trip around me, in ms
let flying = [];

function placeTasks() {
  flying.forEach((a) => a.cancel());
  flying = [];
  $$(".orbit").forEach((o) => (o.textContent = ""));
  const wide = person.offsetWidth * (innerWidth < 760 ? 0.52 : 0.6);
  const high = person.offsetWidth * 0.17;
  ICONS.forEach((icon, i) => {
    ["front", "back"].forEach((side) => {
      const task = document.createElement("div");
      task.className = "task";
      const svg = (name) => `<svg class="icon" viewBox="0 0 24 24"><use href="#i-${name}"/></svg>`;
      task.innerHTML = `<span>${svg(icon)}</span><span class="ok">${svg("check")}</span>`;
      $(".orbit." + side).append(task);

      // Two trips: On the first it is a task, on the second it is done
      const path = [];
      for (let k = 0; k <= 96; k++) {
        const angle = Math.PI - (k / 24) * Math.PI; // Starts at the left edge and comes to the front
        const near = Math.sin(angle); // 1 = in front of me, -1 = behind me
        path.push({
          transform: `translate(${Math.cos(angle) * wide}px, ${near * high}px) scale(${0.88 + near * 0.2})`,
          opacity: (k % 48 < 24) === (side === "front") ? 1 : 0,
        });
      }
      // It changes in the middle of the back, where my body hides it
      const done = [0, 1, 0].map((opacity, n) => ({ opacity, offset: [0, 0.375, 0.875][n], easing: "steps(1, end)" })).concat({ opacity: 0, offset: 1 });
      const time = { duration: ROUND * 2, iterations: Infinity, delay: -(i / ICONS.length + (i % 2)) * ROUND };
      flying.push(task.animate(path, time), $(".ok", task).animate(done, time));
    });
  });
  if (calm) flying.forEach((a) => a.pause());
}
placeTasks();
// Rest when nobody is looking
new IntersectionObserver(([entry]) => {
  person.classList.toggle("rest", !entry.isIntersecting);
  if (!calm) flying.forEach((a) => (entry.isIntersecting ? a.play() : a.pause()));
}).observe(person);

/* 4. Project pictures open in a viewer */
const viewer = $("#viewer");
$$(".shot").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    $("img", viewer).src = link.href;
    $("img", viewer).alt = $("img", link).alt;
    $("p", viewer).textContent = $("figcaption", link.parentElement).textContent;
    viewer.showModal();
    // Phones: Start on the right side, where the camera and alerts are
    const area = $(".viewer-scroll", viewer);
    area.scrollLeft = area.scrollWidth;
  });
});
viewer.addEventListener("click", (event) => {
  if (event.target === viewer || event.target.closest(".close")) viewer.close();
});

/* 5. The contact form */
const form = $("#contact-form");
const button = $("button", form);
const failed = $("#failed");
const sent = $("#sent");
form.noValidate = true; // We show our own messages next to each box

function check(box) {
  let text = "";
  if (!box.value.trim()) {
    text = { name: "Please add your name.", email: "Please add your email, so I can reply.", message: "Please write a short message." }[box.name];
  } else if (box.type === "email" && (box.validity.typeMismatch || !/\.[^.\s]{2,}$/.test(box.value.trim()))) {
    // The browser alone accepts "name@gmail", so I also ask for an ending like .com
    text = "This email doesn't look right. Example: name@gmail.com";
  }
  $("#" + box.name + "-error").textContent = text;
  box.setAttribute("aria-invalid", text ? "true" : "false");
  return !text;
}

const boxes = $$(".field input, .field textarea", form);
boxes.forEach((box) => box.addEventListener("input", () => {
  if (box.getAttribute("aria-invalid") === "true") check(box);
}));

// Long texts are cut at the limit, so say it instead of cutting silently
const message = form.elements.message;
message.addEventListener("input", () => {
  $("#message-hint").hidden = message.value.length < message.maxLength;
});

form.addEventListener("submit", async (event) => {
  event.preventDefault(); // Stop the normal page reload
  if (button.disabled) return; // Already sending
  const wrong = boxes.filter((box) => !check(box));
  if (wrong.length) return wrong[0].focus();

  failed.hidden = true;
  button.disabled = true;
  button.classList.add("busy");
  $(".label", button).textContent = "Sending...";

  try {
    const response = await fetch(form.action, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: new FormData(form), // Everything the visitor typed
      signal: AbortSignal.timeout(15000), // Don't wait forever for an answer
    });
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.message);

    $("#sent-text").textContent = "Thanks, " + form.elements.name.value.trim() + "! I'll reply to " + form.elements.email.value.trim() + ".";
    form.reset();
    $("#message-hint").hidden = true;
    form.hidden = true;
    sent.hidden = false;
    sent.focus({ preventScroll: true });
    sent.scrollIntoView({ block: "center" });
  } catch (error) {
    console.error(error); // The text stays in the form, so nothing is lost
    // After a timeout nobody knows if it arrived, so don't claim that it failed
    $("#failed-title").textContent = error.name === "TimeoutError" ? "I couldn't confirm that your message arrived." : "Your message didn't send.";
    failed.hidden = false;
  }

  button.disabled = false;
  button.classList.remove("busy");
  $(".label", button).textContent = "Send message";
});

$("#again").addEventListener("click", () => {
  sent.hidden = true;
  form.hidden = false;
  boxes[0].focus();
});

/* 6. The light and dark switch */
const root = document.documentElement;
const themeButton = $(".theme");
function showTheme() {
  const dark = root.dataset.theme === "dark";
  themeButton.setAttribute("aria-label", dark ? "Use the light look" : "Use the dark look");
  $('meta[name="theme-color"]').content = dark ? "#150C08" : "#7B4526"; // The color of the phone's top bar
}
themeButton.addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  try { localStorage.theme = root.dataset.theme; } catch {} // Some private windows block saving
  showTheme();
});
showTheme();

/* 7. The ring around the back-to-top button shows how much you have read */
const toTop = $(".to-top");
function showRead() {
  const all = root.scrollHeight - innerHeight;
  toTop.style.setProperty("--read", all > 0 ? Math.min(1, scrollY / all).toFixed(3) : 0);
}
addEventListener("scroll", showRead, { passive: true });
showRead();
