const cards = Array.from(document.querySelectorAll(".service-card"));
const frame = document.getElementById("serviceFrame");
const activeLabel = document.getElementById("activeLabel");
const activeTitle = document.getElementById("activeTitle");
const openLink = document.getElementById("openLink");

function selectService(card) {
    const url = card.dataset.url;
    const name = card.querySelector("strong").textContent;

    cards.forEach((item) => item.classList.remove("active"));
    card.classList.add("active");

    activeLabel.textContent = name;
    activeTitle.textContent = url;
    openLink.href = url;
    frame.src = url;
}

cards.forEach((card) => {
    card.addEventListener("click", () => selectService(card));
});

frame.addEventListener("load", () => {
    const currentPath = new URL(frame.src).pathname;
    cards
        .filter((card) => currentPath.startsWith(card.dataset.url))
        .forEach((card) => card.classList.add("loaded"));
});
