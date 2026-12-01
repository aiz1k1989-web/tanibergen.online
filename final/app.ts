type ArchiveWork = { id?: string; file: string; series?: string; order?: number };
type TanibergenWindow = Window & { TANIBERGEN_WORKS?: ArchiveWork[] };
const archiveWorks = ((window as TanibergenWindow).TANIBERGEN_WORKS ?? []).filter((work) => work && work.file);
const visibleWorks = archiveWorks.slice(0, 98);
const grid = document.querySelector<HTMLElement>("#photo-grid");
const featureImage = document.querySelector<HTMLImageElement>("#feature-image");
const count = document.querySelector<HTMLElement>("#work-count");
const lightbox = document.querySelector<HTMLElement>("#lightbox");
const lightboxImage = document.querySelector<HTMLImageElement>("#lightbox-image");
const caption = document.querySelector<HTMLElement>("#lightbox-caption");
let activeIndex = 0;

const imagePath = (file: string): string => `../${file.replace(/^\.\//, "")}`;
const pad = (value: number): string => String(value).padStart(2, "0");

function showImage(index: number): void {
  if (!lightbox || !lightboxImage || !visibleWorks.length) return;
  activeIndex = (index + visibleWorks.length) % visibleWorks.length;
  const work = visibleWorks[activeIndex];
  lightboxImage.src = imagePath(work.file);
  lightboxImage.alt = `Photograph ${pad(activeIndex + 1)}`;
  if (caption) caption.textContent = `${pad(activeIndex + 1)} / ${pad(visibleWorks.length)}`;
  lightbox.hidden = false;
  document.body.style.overflow = "hidden";
}

function closeViewer(): void {
  if (!lightbox || lightbox.hidden) return;
  lightbox.hidden = true;
  document.body.style.overflow = "";
  if (lightboxImage) lightboxImage.removeAttribute("src");
}

function buildArchive(): void {
  if (!grid || !visibleWorks.length) return;
  if (count) count.textContent = `${visibleWorks.length} frames`;
  const first = visibleWorks[0];
  if (featureImage && first) featureImage.src = imagePath(first.file);

  visibleWorks.slice(1).forEach((work, index) => {
    const workIndex = index + 1;
    const figure = document.createElement("figure");
    figure.className = "archive-card";
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", `Open photograph ${pad(workIndex + 1)}`);
    const image = document.createElement("img");
    image.src = imagePath(work.file);
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    const figcaption = document.createElement("figcaption");
    const label = document.createElement("span");
    label.textContent = work.series ?? "Archive";
    const number = document.createElement("span");
    number.textContent = pad(workIndex + 1);
    figcaption.append(label, number);
    button.append(image);
    button.addEventListener("click", () => showImage(workIndex));
    figure.append(button, figcaption);
    grid.append(figure);
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          currentObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    grid.querySelectorAll(".archive-card").forEach((card) => observer.observe(card));
  } else {
    grid.querySelectorAll(".archive-card").forEach((card) => card.classList.add("is-visible"));
  }
}

document.querySelector("#lightbox-close")?.addEventListener("click", closeViewer);
document.querySelector("#lightbox-prev")?.addEventListener("click", () => showImage(activeIndex - 1));
document.querySelector("#lightbox-next")?.addEventListener("click", () => showImage(activeIndex + 1));
lightbox?.addEventListener("click", (event) => {
  if (event.target === lightbox) closeViewer();
});
document.addEventListener("keydown", (event) => {
  if (!lightbox || lightbox.hidden) return;
  if (event.key === "Escape") closeViewer();
  if (event.key === "ArrowLeft") showImage(activeIndex - 1);
  if (event.key === "ArrowRight") showImage(activeIndex + 1);
});
buildArchive();