const petalField = document.querySelector(".petal-field");

function createPetal() {
  const petal = document.createElement("span");
  petal.className = "floating-petal";
  petal.style.left = `${Math.random() * 100}vw`;
  petal.style.animationDuration = `${7 + Math.random() * 7}s`;
  petal.style.animationDelay = `${Math.random() * 2}s`;
  petal.style.setProperty("--drift", `${-80 + Math.random() * 160}px`);
  petal.style.opacity = `${0.25 + Math.random() * 0.5}`;
  petalField.appendChild(petal);

  petal.addEventListener("animationend", () => petal.remove());
}

for (let i = 0; i < 18; i += 1) {
  createPetal();
}

setInterval(createPetal, 900);
