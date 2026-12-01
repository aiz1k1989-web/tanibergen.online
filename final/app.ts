type ArchiveWork = { file: string; series?: string; order?: number };
const works: ArchiveWork[] = ((window as Window & { TANIBERGEN_WORKS?: ArchiveWork[] }).TANIBERGEN_WORKS ?? []).filter((work) => Boolean(work && work.file));
const mosaic = document.querySelector<HTMLElement>("#home-mosaic");
const archive = document.querySelector<HTMLElement>("#archive-grid");
const viewer = document.querySelector<HTMLElement>("#viewer");
const viewerImage = document.querySelector<HTMLImageElement>("#viewer-image");
const viewerCaption = document.querySelector<HTMLElement>("#viewer-caption");
const count = document.querySelector<HTMLElement>("#work-count");
let current = 0;
const pathFor = (file: string): string => `../${file.replace(/^\.\//, "")}`;
const number = (n: number): string => String(n).padStart(2, "0");

function openViewer(index: number): void {
  if (!viewer || !viewerImage || !works.length) return;
  current = (index + works.length) % works.length;
  viewerImage.src = pathFor(works[current].file);
  viewerImage.alt = `Photograph ${number(current + 1)}`;
  if (viewerCaption) viewerCaption.textContent = `${number(current + 1)} / ${number(works.length)}`;
  viewer.hidden = false;
  document.body.style.overflow = "hidden";
}
function closeViewer(): void {
  if (!viewer) return;
  viewer.hidden = true;
  document.body.style.overflow = "";
  if (viewerImage) viewerImage.removeAttribute("src");
}
function makeCard(work: ArchiveWork, index: number, className: string, parent: HTMLElement | null): void {
  if (!parent) return;
  const figure = document.createElement("figure");
  figure.className = className;
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-label", `Open photograph ${number(index + 1)}`);
  const img = document.createElement("img");
  img.src = pathFor(work.file);
  img.alt = "";
  img.loading = index < 8 ? "eager" : "lazy";
  img.decoding = "async";
  const caption = document.createElement("figcaption");
  const series = document.createElement("span");
  series.textContent = work.series || "Archive";
  const id = document.createElement("span");
  id.textContent = number(index + 1);
  caption.append(series, id);
  button.append(img);
  button.addEventListener("click", () => openViewer(index));
  figure.append(button);
  if (className === "archive-item") figure.append(caption);
  parent.append(figure);
}
function revealCards(parent: HTMLElement | null): void {
  if (!parent) return;
  const cards = parent.querySelectorAll("figure");
  if (!("IntersectionObserver" in window)) {
    cards.forEach((card) => card.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.04, rootMargin: "0px 0px -5% 0px" });
  cards.forEach((card) => observer.observe(card));
}
function init(): void {
  if (!works.length) return;
  works.slice(0, 8).forEach((work, index) => makeCard(work, index, "mosaic-item", mosaic));
  works.forEach((work, index) => makeCard(work, index, "archive-item", archive));
  if (count) count.textContent = `${works.length} frames`;
  revealCards(mosaic);
  revealCards(archive);
}
document.querySelector("#viewer-close")?.addEventListener("click", closeViewer);
document.querySelector("#viewer-prev")?.addEventListener("click", () => openViewer(current - 1));
document.querySelector("#viewer-next")?.addEventListener("click", () => openViewer(current + 1));
viewer?.addEventListener("click", (event) => { if (event.target === viewer) closeViewer(); });
document.addEventListener("keydown", (event) => {
  if (!viewer || viewer.hidden) return;
  if (event.key === "Escape") closeViewer();
  if (event.key === "ArrowLeft") openViewer(current - 1);
  if (event.key === "ArrowRight") openViewer(current + 1);
});
init();