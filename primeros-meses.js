const music = document.querySelector(".background-music");
const musicButton = document.querySelector(".music-button");
const gallery = document.querySelector(".photo-gallery");
const galleryDots = document.querySelector(".gallery-dots");
const uploadInput = document.querySelector(".memory-upload");
const uploadStatus = document.querySelector(".upload-status");
const currentPhoto = document.querySelector(".current-photo");
const totalPhotos = document.querySelector(".total-photos");
const previousButton = document.querySelector('[data-direction="prev"]');
const nextButton = document.querySelector('[data-direction="next"]');
const petalField = document.querySelector(".petal-field");
let activeIndex = 0;
let uploadedUrls = [];

const starterMemories = [
  { type: "image", src: "assets/meses/foto1.jpg", title: "Un comienzo bonito", note: "Todo empezó a sentirse aún más especial ♡", alt: "Un recuerdo especial de los primeros meses" },
  { type: "video", src: "assets/meses/IMG_5953.mp4", title: "Un baile inolvidable", note: "De esos momentos que dan ganas de repetir." },
  { type: "image", src: "assets/meses/IMG_5075.jpg", title: "Una sonrisa para guardar", note: "Un instante que siempre queremos recordar." },
  { type: "image", src: "assets/meses/IMG_5961.jpg", title: "Un instante nuestro", note: "Qué suerte coincidir contigo." },
  { type: "image", src: "assets/meses/IMG_5962.jpg", title: "Con mucho cariño", note: "Los detalles pequeños también se quedan." },
  { type: "live-photo", src: "assets/meses/IMG_5965.HEIC", videoSrc: "assets/meses/IMG_5965.MOV", title: "Para atesorar", note: "Un pedacito de nuestra historia en movimiento." },
  { type: "live-photo", src: "assets/meses/IMG_5967.HEIC", videoSrc: "assets/meses/IMG_5967.MOV", title: "Nuestra historia", note: "Y todavía nos quedan tantos recuerdos por crear." },
  { type: "live-photo", src: "assets/meses/IMG_5968.HEIC", videoSrc: "assets/meses/IMG_5968.MOV", title: "Siempre tú", note: "Mi lugar favorito sigue siendo a tu lado ♡" },
];

const imageExtensions = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i;
const videoExtensions = /\.(mov|mp4|m4v|webm|ogg|ogv|3gp)$/i;

function isHeic(source) {
  return /\.(heic|heif)(?:$|[?#])/i.test(source);
}

function isVideo(file) {
  return file.type.startsWith("video/") || videoExtensions.test(file.name);
}

function normalizedStem(name) {
  return name.replace(/\.(?:mp4\.)?(?:heic|heif|mov|mp4|m4v|webm|ogg|ogv|3gp|jpe?g|png|webp|gif|bmp|avif)$/i, "").toLocaleLowerCase();
}

async function convertHeicToJpeg(blob) {
  if (typeof window.heic2any !== "function") throw new Error("No está disponible el conversor HEIC.");
  const converted = await window.heic2any({ blob, toType: "image/jpeg", quality: 0.9 });
  const jpegBlob = Array.isArray(converted) ? converted[0] : converted;
  const jpegUrl = URL.createObjectURL(jpegBlob);
  uploadedUrls.push(jpegUrl);
  return jpegUrl;
}

async function recoverHeicPreview(memory, image) {
  if (image.dataset.conversionTried) return;
  image.dataset.conversionTried = "true";
  try {
    let blob = memory.file;
    if (!blob) {
      const response = await fetch(memory.src);
      if (!response.ok) throw new Error("No se pudo leer la foto HEIC.");
      blob = await response.blob();
    }
    image.src = await convertHeicToJpeg(blob);
  } catch {
    if (image.complete && image.naturalWidth > 0) return;
    const fallback = document.createElement("span");
    fallback.className = "heic-fallback";
    fallback.textContent = "No se pudo abrir esta HEIC. Selecciónala con «Subir fotos y videos» o abre la página desde un servidor local para convertirla.";
    image.replaceWith(fallback);
  }
}

function updateMusicButton(isPlaying) {
  musicButton.classList.toggle("is-playing", isPlaying);
  musicButton.setAttribute("aria-pressed", String(isPlaying));
  musicButton.setAttribute("aria-label", isPlaying ? "Pausar música" : "Activar música");
  musicButton.querySelector("span").textContent = isPlaying ? "Pausar música" : "Activar música";
}

musicButton.addEventListener("click", async () => {
  if (music.paused) {
    try {
      await music.play();
    } catch {
      updateMusicButton(false);
    }
  } else {
    music.pause();
  }
});

music.addEventListener("play", () => updateMusicButton(true));
music.addEventListener("pause", () => updateMusicButton(false));
music.play().catch(() => updateMusicButton(false));

function createMemoryCard(memory, index) {
  const slide = document.createElement("article");
  slide.className = "photo-slide";

  const frame = document.createElement("figure");
  frame.className = "photo-frame";

  if (memory.type === "video-placeholder") {
    const placeholder = document.createElement("div");
    placeholder.className = "video-placeholder";
    placeholder.setAttribute("aria-label", "Espacio para cargar un video");
    const playIcon = document.createElement("span");
    playIcon.setAttribute("aria-hidden", "true");
    playIcon.textContent = "▶";
    const prompt = document.createElement("span");
    prompt.textContent = "Aquí va tu video ♡";
    placeholder.append(playIcon, prompt);
    frame.appendChild(placeholder);
  } else if (memory.type === "video" || memory.type === "live-photo") {
    const video = document.createElement("video");
    video.src = memory.type === "live-photo" ? memory.videoSrc : memory.src;
    video.autoplay = true;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "auto";
    video.setAttribute("aria-label", memory.title);
    frame.appendChild(video);

    if (memory.type === "live-photo") {
      const image = document.createElement("img");
      image.src = memory.src;
      image.alt = memory.alt || memory.title;
      image.loading = "lazy";
      image.addEventListener("error", () => recoverHeicPreview(memory, image), { once: true });
      image.hidden = true;
      frame.insertBefore(image, video);
    }

    const soundButton = document.createElement("button");
    soundButton.className = "media-sound-toggle";
    soundButton.type = "button";
    soundButton.textContent = "🔊 Activar sonido";
    soundButton.setAttribute("aria-label", `Activar sonido de ${memory.title}`);
    soundButton.setAttribute("aria-pressed", "false");
    soundButton.addEventListener("click", async () => {
      video.muted = !video.muted;
      soundButton.textContent = video.muted ? "🔊 Activar sonido" : "🔇 Silenciar";
      soundButton.setAttribute("aria-label", video.muted ? `Activar sonido de ${memory.title}` : `Silenciar ${memory.title}`);
      soundButton.setAttribute("aria-pressed", String(!video.muted));
      if (video.paused) {
        try {
          await video.play();
        } catch {
          uploadStatus.textContent = "El navegador no pudo reproducir este video. Prueba convertirlo a MP4 (H.264).";
        }
      }
    });
    frame.appendChild(soundButton);

    if (memory.type === "live-photo") {
      video.addEventListener("error", () => {
        video.hidden = true;
        image.hidden = false;
        soundButton.hidden = true;
        uploadStatus.textContent = "Este navegador no reproduce este MOV; se muestra la foto fija. Puedes convertir el video a MP4 (H.264).";
      }, { once: true });
      video.play().catch(() => {});
    }
    if (memory.type === "video") video.play().catch(() => {});
  } else {
    const image = document.createElement("img");
    image.src = memory.src;
    image.alt = memory.alt || memory.title;
    image.loading = "lazy";
    if (isHeic(memory.file?.name || memory.src)) image.addEventListener("error", () => recoverHeicPreview(memory, image), { once: true });
    frame.appendChild(image);
  }

  const caption = document.createElement("figcaption");
  caption.textContent = memory.title;
  frame.appendChild(caption);
  const note = document.createElement("p");
  note.className = "photo-note";
  note.textContent = memory.note || (memory.type === "video" ? "Un recuerdo para volver a vivir." : "Un pedacito de nuestra historia ♡");
  slide.append(frame, note);
  return slide;
}

function renderGallery(memories) {
  gallery.replaceChildren(...memories.map(createMemoryCard));
  gallery.scrollLeft = 0;
  galleryDots.replaceChildren(...memories.map((memory, index) => {
    const dot = document.createElement("button");
    dot.className = `gallery-dot${index === 0 ? " is-active" : ""}`;
    dot.type = "button";
    dot.setAttribute("aria-label", `Mostrar recuerdo ${index + 1}`);
    if (index === 0) dot.setAttribute("aria-current", "true");
    dot.addEventListener("click", () => showPhoto(index));
    return dot;
  }));
  activeIndex = 0;
  updateGalleryStatus();
}

uploadInput.addEventListener("change", () => {
  const selectedFiles = [...uploadInput.files];
  const supportedFiles = selectedFiles.filter((file) => file.type.startsWith("image/") || file.type.startsWith("video/") || imageExtensions.test(file.name) || videoExtensions.test(file.name));
  uploadedUrls.forEach((url) => URL.revokeObjectURL(url));
  uploadedUrls = [];

  if (supportedFiles.length === 0) {
    uploadStatus.textContent = "Elige al menos una imagen o un video compatible.";
    uploadInput.value = "";
    return;
  }

  const filesByStem = new Map();
  supportedFiles.forEach((file) => {
    const stem = normalizedStem(file.name);
    const group = filesByStem.get(stem) || {};
    if (isVideo(file)) group.video = file;
    else group.image = file;
    filesByStem.set(stem, group);
  });

  const memories = [...filesByStem.values()].map(({ image, video }) => {
    const mainFile = image || video;
    const urlFor = (file) => {
      const url = URL.createObjectURL(file);
      uploadedUrls.push(url);
      return url;
    };
    const title = mainFile.name.replace(/\.(mp4\.)?(jpe?g|png|webp|gif|bmp|avif|heic|heif|mov|mp4|m4v|webm|ogg|ogv|3gp)$/i, "") || "Nuestro recuerdo";
    if (image && video) {
      return { type: "live-photo", src: urlFor(image), videoSrc: urlFor(video), file: image, title, alt: title };
    }
    return {
      type: isVideo(mainFile) ? "video" : "image",
      src: urlFor(mainFile),
      file: mainFile,
      title,
      alt: title,
    };
  });

  renderGallery(memories);
  const pairedCount = memories.filter((memory) => memory.type === "live-photo").length;
  uploadStatus.textContent = `Se cargaron ${memories.length} ${memories.length === 1 ? "recuerdo" : "recuerdos"}${pairedCount ? `; ${pairedCount} foto${pairedCount === 1 ? "" : "s"} con movimiento emparejada${pairedCount === 1 ? "" : "s"}` : ""}.`;
  uploadInput.value = "";
});

function showPhoto(index) {
  const slides = [...gallery.querySelectorAll(".photo-slide")];
  activeIndex = Math.max(0, Math.min(index, slides.length - 1));
  slides[activeIndex].scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  updateGalleryStatus();
}

function updateGalleryStatus() {
  const slides = [...gallery.querySelectorAll(".photo-slide")];
  const dots = [...galleryDots.querySelectorAll(".gallery-dot")];
  if (slides.length === 0) return;

  const galleryCenter = gallery.getBoundingClientRect().left + gallery.clientWidth / 2;
  activeIndex = slides.reduce((closestIndex, slide, index) => {
    const slideCenter = slide.getBoundingClientRect().left + slide.offsetWidth / 2;
    const closestCenter = slides[closestIndex].getBoundingClientRect().left + slides[closestIndex].offsetWidth / 2;
    return Math.abs(slideCenter - galleryCenter) < Math.abs(closestCenter - galleryCenter) ? index : closestIndex;
  }, 0);

  currentPhoto.textContent = String(activeIndex + 1);
  totalPhotos.textContent = String(slides.length);
  dots.forEach((dot, index) => {
    const isActive = index === activeIndex;
    dot.classList.toggle("is-active", isActive);
    if (isActive) dot.setAttribute("aria-current", "true");
    else dot.removeAttribute("aria-current");
  });
  previousButton.disabled = activeIndex === 0;
  nextButton.disabled = activeIndex === slides.length - 1;
}

previousButton.addEventListener("click", () => showPhoto(activeIndex - 1));
nextButton.addEventListener("click", () => showPhoto(activeIndex + 1));

let scrollFrame;
gallery.addEventListener("scroll", () => {
  cancelAnimationFrame(scrollFrame);
  scrollFrame = requestAnimationFrame(updateGalleryStatus);
}, { passive: true });
window.addEventListener("resize", updateGalleryStatus);
renderGallery(starterMemories);

function createPetal() {
  if (!petalField || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const petal = document.createElement("span");
  petal.className = "floating-petal";
  petal.style.left = `${Math.random() * 100}%`;
  petal.style.animationDuration = `${8 + Math.random() * 7}s`;
  petal.style.animationDelay = `${Math.random() * 2}s`;
  petal.style.setProperty("--drift", `${-90 + Math.random() * 180}px`);
  petal.style.opacity = `${0.25 + Math.random() * 0.5}`;
  petalField.appendChild(petal);
  petal.addEventListener("animationend", () => petal.remove(), { once: true });
}

if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  for (let index = 0; index < 12; index += 1) createPetal();
  window.setInterval(createPetal, 900);
}