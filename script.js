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

/* 2. Cards fade in when you scroll to them */
const seen = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add("in");
    seen.unobserve(entry.target);
  });
}, { threshold: 0.12 });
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

/* The menu is see-through on the blue first screen */
const hero = $("#home");
/* The boring pile: Each slip moves from its messy place to the tidy list */
const pile = $("#pile");
const slips = $$(".slips li");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const canPin = () => !calm && innerHeight >= 600;

function onScroll() {
  document.documentElement.classList.toggle("at-top", hero.getBoundingClientRect().bottom > 70);
  if (!pile.classList.contains("live")) return;
  const box = pile.getBoundingClientRect();
  const p = Math.min(1, Math.max(0, -box.top / (box.height - innerHeight)));
  let done = 0;
  slips.forEach((slip, i) => {
    const t = Math.min(1, Math.max(0, (p - 0.05 - i * 0.11) / 0.25)); // One after another
    slip.style.setProperty("--m", (1 - t) ** 2);
    slip.classList.toggle("done", t === 1);
    done += t === 1;
  });
  $("#count").textContent = done;
}

function setUp() {
  pile.classList.toggle("live", canPin());
  const small = innerWidth < 760;
  slips.forEach((slip, i) => {
    slip.style.setProperty("--x", slip.dataset.x * (small ? 0.3 : 0.6));
    slip.style.setProperty("--y", (2.5 - i) * (small ? 42 : 54)); // Pull all slips into one heap
    if (!canPin()) { slip.style.setProperty("--m", 0); $("#count").textContent = 6; }
  });
  onScroll();
}
slips.forEach((slip) => (slip.dataset.x = slip.style.getPropertyValue("--x")));
let lastWidth = 0;
addEventListener("resize", () => { if (innerWidth !== lastWidth) { lastWidth = innerWidth; setUp(); } });
addEventListener("scroll", onScroll, { passive: true });
setUp();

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
  } else if (box.validity.typeMismatch) {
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

form.addEventListener("submit", async (event) => {
  event.preventDefault(); // Stop the normal page reload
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
    });
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.message);

    $("#sent-text").textContent = "Thanks, " + form.elements.name.value.trim() + "! I'll reply to " + form.elements.email.value.trim() + ".";
    form.reset();
    form.hidden = true;
    sent.hidden = false;
    sent.focus({ preventScroll: true });
    sent.scrollIntoView({ block: "center" });
  } catch (error) {
    console.error(error); // The text stays in the form, so nothing is lost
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
