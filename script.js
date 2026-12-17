const generateButton = document.querySelector("#generate-button");
const saveButton = document.querySelector("#save-button");
const paletteContainer = document.querySelector("#palette-container");
const paletteSize = document.querySelector("#palette-size");
const savedContainer = document.querySelector("#saved-container");
const toast = document.querySelector("#toast");
const formatOptions = document.querySelectorAll('input[name="color-format"]');

let paletteColors = [];
let lockedColors = [];
let currentFormat = "hex";
const storageKey = "colorflyPalettes";

function showMessage(message) {
    toast.textContent = message;
}

function generateRandomHSL() {
    const hue = Math.floor(Math.random() * 360);
    const saturation = Math.floor(Math.random() * 41) + 60;
    const lightness = Math.floor(Math.random() * 31) + 40;
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

function hslToHex(hsl) {
    const values = hsl.match(/\d+/g);
    const hue = Number(values[0]);
    const saturation = Number(values[1]) / 100;
    const lightness = Number(values[2]) / 100;
    const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
    const x = chroma * (1 - Math.abs((hue / 60) % 2 - 1));
    const m = lightness - chroma / 2;
    let red = 0;
    let green = 0;
    let blue = 0;

    if (hue < 60) { red = chroma; green = x; }
    else if (hue < 120) { red = x; green = chroma; }
    else if (hue < 180) { green = chroma; blue = x; }
    else if (hue < 240) { green = x; blue = chroma; }
    else if (hue < 300) { red = x; blue = chroma; }
    else { red = chroma; blue = x; }

    red = Math.round((red + m) * 255);
    green = Math.round((green + m) * 255);
    blue = Math.round((blue + m) * 255);

    return "#" + [red, green, blue]
        .map(value => value.toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase();
}

function createRandomColor() {
    const hsl = generateRandomHSL();
    return { hsl: hsl, hex: hslToHex(hsl) };
}

function createLipCard(color, index) {
    const lipCard = document.createElement("article");
    lipCard.classList.add("lip-card");

    const lips = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    lips.setAttribute("viewBox", "0 0 200 120");
    lips.classList.add("lips");
    lips.setAttribute("role", "img");
    lips.setAttribute("aria-label", `Lip illustration in ${color.hex}`);

    const upperLip = document.createElementNS("http://www.w3.org/2000/svg", "path");
    upperLip.setAttribute("d", "M12 55 C35 45, 50 28, 73 30 C87 30, 94 40, 100 43 C106 40, 113 30, 127 30 C150 28, 165 45, 188 55 C155 65, 130 58, 100 57 C70 58, 45 65, 12 55Z");
    upperLip.setAttribute("fill", color.hex);
    lips.appendChild(upperLip);

    const lowerLip = document.createElementNS("http://www.w3.org/2000/svg", "path");
    lowerLip.setAttribute("d", "M12 58 C40 65, 70 61, 100 59 C130 61, 160 65, 188 58 C165 80, 135 94, 100 94 C65 94, 35 80, 12 58Z");
    lowerLip.setAttribute("fill", color.hex);
    lips.appendChild(lowerLip);
    lipCard.appendChild(lips);

    const colorLabel = document.createElement("p");
    colorLabel.classList.add("color-label");
    colorLabel.textContent = currentFormat === "hex" ? color.hex : color.hsl;
    lipCard.appendChild(colorLabel);

    const actions = document.createElement("div");
    actions.classList.add("card-actions");

    const lockButton = document.createElement("button");
    lockButton.type = "button";
    lockButton.classList.add("lock-button");
    lockButton.textContent = lockedColors[index] ? "Unlock" : "Lock";
    lockButton.title = "Keep this colour when generating a new palette.";
    lockButton.setAttribute("aria-pressed", String(Boolean(lockedColors[index])));
    lockButton.setAttribute("aria-label", `${lockedColors[index] ? "Unlock" : "Lock"} colour ${index + 1}`);

    lockButton.addEventListener("click", () => {
        lockedColors[index] = !lockedColors[index];
        lockButton.textContent = lockedColors[index] ? "Unlock" : "Lock";
        lockButton.setAttribute("aria-pressed", String(lockedColors[index]));
        lockButton.setAttribute("aria-label", `${lockedColors[index] ? "Unlock" : "Lock"} colour ${index + 1}`);
        showMessage(lockedColors[index] ? "Color locked." : "Color unlocked.");
    });

    actions.appendChild(lockButton);

    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.classList.add("copy-button");
    copyButton.textContent = currentFormat === "hex" ? "Copy HEX" : "Copy HSL";
    copyButton.title = `Copy this colour's ${currentFormat.toUpperCase()} code to your clipboard.`;

    copyButton.addEventListener("click", async () => {
        const colorCode = currentFormat === "hex" ? color.hex : color.hsl;

        try {
            await navigator.clipboard.writeText(colorCode);
            showMessage(`${colorCode} copied to clipboard.`);
        } catch (error) {
            showMessage("Clipboard access is unavailable in this browser.");
        }
    });

    actions.appendChild(copyButton);
    lipCard.appendChild(actions);

    return lipCard;
}

function renderPalette() {
    paletteContainer.innerHTML = "";
    paletteColors.forEach((color, index) => {
        paletteContainer.appendChild(createLipCard(color, index));
    });
}

function generatePalette() {
    const numberOfColors = Number(paletteSize.value);

    for (let i = 0; i < numberOfColors; i++) {
        if (!lockedColors[i] || !paletteColors[i]) {
            paletteColors[i] = createRandomColor();
        }
    }

    paletteColors = paletteColors.slice(0, numberOfColors);
    lockedColors = lockedColors.slice(0, numberOfColors);

    renderPalette();
    showMessage("A fresh palette is ready!");
}

function getSavedPalettes() {
    try {
        return JSON.parse(localStorage.getItem(storageKey)) || [];
    } catch (error) {
        return [];
    }
}

function renderSavedPalettes() {
    const savedPalettes = getSavedPalettes();
    savedContainer.innerHTML = "";

    if (savedPalettes.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.classList.add("empty-message");
        emptyMessage.textContent = "Your saved palettes will appear here.";
        savedContainer.appendChild(emptyMessage);
        return;
    }

    savedPalettes.forEach(savedPalette => {
        const paletteRow = document.createElement("div");
        paletteRow.classList.add("saved-palette");

        const swatches = document.createElement("div");
        swatches.classList.add("saved-swatches");

        savedPalette.colors.forEach(color => {
            const swatch = document.createElement("span");
            swatch.classList.add("saved-swatch");
            swatch.style.backgroundColor = color.hex;
            swatch.title = color.hex;
            swatches.appendChild(swatch);
        });

        paletteRow.appendChild(swatches);

        const actions = document.createElement("div");
        actions.classList.add("saved-actions");

        const loadButton = document.createElement("button");
        loadButton.type = "button";
        loadButton.classList.add("secondary-button");
        loadButton.textContent = "Load";
        loadButton.title = "Load this saved colour palette.";

        loadButton.addEventListener("click", () => {
            paletteColors = savedPalette.colors;
            lockedColors = paletteColors.map(() => false);
            paletteSize.value = String(paletteColors.length);
            renderPalette();
            showMessage("Saved palette loaded.");
        });

        actions.appendChild(loadButton);

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.classList.add("delete-button");
        deleteButton.textContent = "Delete";
        deleteButton.title = "Delete this saved colour palette.";

        deleteButton.addEventListener("click", () => {
            const updatedPalettes = getSavedPalettes().filter(item => item.id !== savedPalette.id);
            localStorage.setItem(storageKey, JSON.stringify(updatedPalettes));
            renderSavedPalettes();
            showMessage("Saved palette deleted.");
        });

        actions.appendChild(deleteButton);

        paletteRow.appendChild(actions);
        savedContainer.appendChild(paletteRow);
    });
}

function savePalette() {
    if (paletteColors.length === 0) {
        showMessage("Generate a palette before saving it.");
        return;
    }

    const savedPalettes = getSavedPalettes();
    savedPalettes.unshift({ id: Date.now(), colors: paletteColors });

    localStorage.setItem(storageKey, JSON.stringify(savedPalettes));
    renderSavedPalettes();
    showMessage("Palette saved!");
}

formatOptions.forEach(option => {
    option.addEventListener("change", () => {
        currentFormat = option.value;
        renderPalette();
        showMessage(`Showing ${currentFormat.toUpperCase()} values.`);
    });
});

generateButton.addEventListener("click", generatePalette);
saveButton.addEventListener("click", savePalette);

renderSavedPalettes();
generatePalette();

