let departureBoardFontData = {};
let departureBoardTargetPosition = null;
let departureBoardActivePlacementItem = null;
let departureBoardPlacedItems = [];
let departureBoardSelectedPlacedItem = null;
let departureBoardTime = {
    hour: 12,
    minute: 34
};
let departureBoardFrameWidth = 12;
let departureBoardFrameHeight = 2;
let departureBoardDisplays = [
    {
        id: 1,
        name: "一表示目を設定中",
        duration: 6,
        blinkOnTime: 1,
        blinkOffTime: 0.5,
        blinkCycleStart: Date.now(),
        width: 12,
        height: 2,
        defaultLanguage: "ja",
        placedItems: departureBoardPlacedItems,
        languageCycleStart: Date.now()
    }
];
let departureBoardActiveDisplayId = 1;
let departureBoardNextDisplayId = 2;
let departureBoardDisplayTimer = null;
let departureBoardIsPlaying = false;
let departureBoardAutoLanguageTimer = null;
let departureBoardDisplayUiInitialized = false;
let departureBoardBlinkTimer = null;

const departureBoardData = {
    upper: {
        type: "快速",
        destination: "東京",
        time: "23:15",
        line: "山手線",
        platform: "2番線"
    },

    lower: {
        type: "快速",
        destination: "新宿",
        time: "23:20",
        line: "中央線",
        platform: "1番線"
    }
};

const departureBoardCatalog = {};
const departureBoardSelectedData = {};

const departureBoardCategoryPaths = {
    type: "data/departureBoard/type.json",
    destination: "data/departureBoard/destination.json",
    time: "data/departureBoard/time.json",
    line: "data/departureBoard/line.json",
    trainName: "data/departureBoard/trainName.json",
    trainNumber: "data/departureBoard/trainNumber.json",
    platform: "data/departureBoard/platform.json",
    door: "data/departureBoard/door.json",
    cars: "data/departureBoard/cars.json",
    delay: "data/departureBoard/delay.json",
    next: "data/departureBoard/next.json",
    first: "data/departureBoard/first.json",
    greenCar: "data/departureBoard/greenCar.json",
    approach: "data/departureBoard/approach.json"
};

async function selectDepartureBoard() {
    const vehicleSelector = document.getElementById("vehicleSelector");
    const departureBoard = document.getElementById("departureBoard");
    const simulator = document.getElementById("simulator");
    const directionSidebar = document.getElementById("sidebar");
    radius = 2.5;
    pitch = 6;
    if (!vehicleSelector || !simulator || !directionSidebar || !departureBoard) {
        console.error("画面が見つかりません");
        return;
    }
    if (simulator.dataset.loadingDepartureBoard === "true") return;
    simulator.dataset.loadingDepartureBoard = "true";

    try {
        document.body.classList.add("simulatorMode");
        isDepartureBoard = true;
        clearInterval(scrollTimer);
        scrollTimer = null;
        await showScreenSmoothly(simulator, vehicleSelector);
        directionSidebar.hidden = true;
        departureBoard.hidden = false;
        ensureDepartureBoardDisplayUI();
        const canvas = document.getElementById("led");
        const ctx = canvas.getContext("2d");
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        sizeLed.width = departureBoardFrameWidth * 96;
        sizeLed.height = departureBoardFrameHeight * 96;
        cacheCanvas.width = sizeLed.width;
        cacheCanvas.height = sizeLed.height;
        slideTransitionCanvas.width = sizeLed.width;
        slideTransitionCanvas.height = sizeLed.height;
        isDepartureBoardActive = true;
        setVehicleSelectButton();
        await loadDepartureBoardFont();
        await loadDepartureBoardTimeFont();
        renderDepartureBoard();
        render();
    } catch (error) {
        console.error("発車標の起動に失敗しました:", error);
    } finally {
        delete simulator.dataset.loadingDepartureBoard;
    }
    for (const item of Object.keys(departureBoardCategoryPaths)) {
        try {
            await loadDepartureBoardCategory(item);
        } catch (error) {
            console.error(`${item}: 読み込み失敗`, error);
            departureBoardCatalog[item] = [];
        }
    }

    renderDepartureBoardItemButtons();
    renderDepartureBoardOptionGroups();
    renderDepartureBoard();
    renderDepartureBoardLayoutGrid();
    renderDepartureBoardDisplayControls();
    scheduleDepartureBoardAutoLanguage();
}

const departureBoardItems = [];
const departureBoardItemSettings = {};

const departureBoardItemNames = {
    type: "種別",
    destination: "行先",
    time: "時刻",
    line: "路線名",
    trainName: "列車名",
    trainNumber: "号数",
    platform: "のりば",
    door: "ドア数",
    cars: "両数",
    delay: "遅れ",
    next: "先発・後発",
    first: "始発",
    greenCar: "グリーン車",
    approach: "電車接近表示"
};

const departureBoardItemWidthRanges = {
    type: {
        min: 1,
        max: 3
    },
    destination: {
        min: 3,
        max: 6
    },
    time: {
        min: 2,
        max: 4
    },
    line: {
        min: 2,
        max: 4
    },
    trainName: {
        min: 3,
        max: 7
    },
    trainNumber: {
        min: 2,
        max: 2
    },
    platform: {
        min: 1,
        max: 1
    },
    door: {
        min: 2,
        max: 3
    },
    cars: {
        min: 2,
        max: 2
    },
    delay: {
        min: 3,
        max: 4
    },
    next: {
        min: 2,
        max: 4
    },
    first: {
        min: 1,
        max: 3
    },
    greenCar: {
        min: 1,
        max: 1
    },
    approach: {
        min: 8,
        max: 27
    }
};

const departureBoardItemDefaults = {
    type: {
        color: "#FF8000",
        backgroundColor: "#000000",
        blink: false
    },
    destination: {
        color: "#FF8000",
        backgroundColor: "#000000",
        blink: false
    },
    time: {
        color: "#00FF00",
        backgroundColor: "#000000",
        blink: false
    },
    line: {
        color: "#FF8000",
        backgroundColor: "#000000",
        blink: false
    },
    trainName: {
        color: "#FF0000",
        backgroundColor: "#000000",
        blink: false
    },
    trainNumber: {
        color: "#FF0000",
        backgroundColor: "#000000",
        blink: false
    },
    platform: {
        color: "#FF8000",
        backgroundColor: "#000000",
        blink: false
    },
    door: {
        color: "#00FF00",
        backgroundColor: "#000000",
        blink: false
    },
    cars: {
        color: "#00FF00",
        backgroundColor: "#000000",
        blink: false
    },
    delay: {
        color: "#FF0000",
        backgroundColor: "#000000",
        blink: false
    },
    next: {
        color: "#FF8000",
        backgroundColor: "#000000",
        blink: false
    },
    first: {
        color: "#FF0000",
        backgroundColor: "#000000",
        blink: false
    },
    greenCar: {
        color: "#00FF00",
        backgroundColor: "#000000",
        blink: false
    },
    approach: {
        color: "#FF0000",
        backgroundColor: "#000000",
        blink: true
    }
};

function getDepartureBoardItemWidth(item) {
    if (item === "approach") {
        return departureBoardFrameWidth;
    }
    return (
        Number(departureBoardItemSettings[item]?.widthUnits) || 1
    );
}

function getDepartureBoardPlacedItemWidth(
    placed,
    frameWidth = departureBoardFrameWidth
) {
    if (placed?.item === "approach") {
        return frameWidth;
    }
    return Number(placed?.widthUnits) || 1;
}

function getDepartureBoardItemWidthLabel(item) {
    if (item === "approach") {
        return "枠幅いっぱい";
    }
    return `${getDepartureBoardItemWidth(item)}マス`;
}

function addDepartureBoardItem(item) {
    if (departureBoardItems.includes(item)) return;
    const range = departureBoardItemWidthRanges[item] ?? {
        min: 1,
        max: 6
    };
    departureBoardItems.push(item);
    if (departureBoardItems.includes(item)) {
        document.getElementById("departureBoardSelectedItemsLabel").hidden = false;
    }
    const defaults = departureBoardItemDefaults[item] ?? {
        color: "#ffffff",
        backgroundColor: "#000000",
        blink: false
    };
    departureBoardItemSettings[item] = {
        widthUnits:
            item === "approach"
                ? departureBoardFrameWidth
                : range.min,
        ...defaults,
        language: "default",
    };
    clearDepartureBoardError();
    renderDepartureBoardItems();
    renderDepartureBoard();
    renderDepartureBoardOptionGroups();
}

function renderDepartureBoardItems() {
    const hasItems = departureBoardItems.length > 0;
    document.getElementById("departureBoardSelectedItemsLabel").hidden = !hasItems;
    const container = document.getElementById(
        "departureBoardSelectedItems"
    );
    container.innerHTML = "";
    departureBoardItems.forEach(item => {
        const settings = departureBoardItemSettings[item];
        const selectedPlacedItem =
            departureBoardSelectedPlacedItem?.item === item
                ? departureBoardSelectedPlacedItem
                : null;
        const itemElement = document.createElement("div");
        itemElement.classList.add("departureBoardSelectedItem");
        const name = document.createElement("span");
        name.textContent = departureBoardItemNames[item];
        name.classList.add("departureBoardItemName");
        name.style.color = "#30383d";
        const settingsArea = document.createElement("div");
        settingsArea.classList.add("departureBoardItemSettings");
        const range = departureBoardItemWidthRanges[item] ?? {
            min: 1,
            max: 6
        };
        settings.widthUnits = Math.max(
            range.min,
            Math.min(range.max, settings.widthUnits)
        );
        const widthLabel = document.createElement("label");
        widthLabel.classList.add("departureBoardWidthLabel");
        widthLabel.append("マス数: ");
        const widthInput = document.createElement("input");
        widthInput.type = "range";
        widthInput.min = range.min;
        widthInput.max = range.max;
        widthInput.step = 1;
        const currentWidth = selectedPlacedItem?.widthUnits ?? settings.widthUnits;
        widthInput.value = currentWidth;
        widthInput.classList.add("departureBoardWidthInput");
        const widthOutput = document.createElement("output");
        widthOutput.textContent = `${currentWidth}マス`;
        widthLabel.appendChild(widthInput);
        widthLabel.appendChild(widthOutput);
        widthInput.addEventListener("input", () => {
            const newWidth = Number(widthInput.value);
            if (selectedPlacedItem) {
                const oldWidth = Number(selectedPlacedItem.widthUnits) || 1;
                if (selectedPlacedItem.x + newWidth > departureBoardFrameWidth) {
                    widthInput.value = oldWidth;
                    showDepartureBoardError(
                        "幅を広げると右端からはみ出します。"
                    );
                    return;
                }
                const overlaps = departureBoardPlacedItems.some(other => {
                    if (other === selectedPlacedItem) return false;
                    const otherWidth = Number(other.widthUnits) || 1;
                    return (
                        other.y === selectedPlacedItem.y &&
                        selectedPlacedItem.x < other.x + otherWidth &&
                        selectedPlacedItem.x + newWidth > other.x
                    );
                });
                if (overlaps) {
                    widthInput.value = oldWidth;
                    showDepartureBoardError(
                        "幅を変更するとほかの項目と重なります。"
                    );
                    return;
                }
                selectedPlacedItem.widthUnits = newWidth;
            } else {
                settings.widthUnits = newWidth;
                if (departureBoardActivePlacementItem === item) {
                    const width = settings.widthUnits;
                    if (item === "time") {
                        const hourInput = document.querySelector(
                            ".departureBoardHourInput"
                        );
                        const minuteInput = document.querySelector(
                            ".departureBoardMinuteInput"
                        );
                        const timeText =
                            `${hourInput.value}:` +
                            `${String(minuteInput.value).padStart(2, "0")}`;
                        document.getElementById(
                            "departureBoardLayoutPosition"
                        ).textContent =
                            `時刻「${timeText}」（${width}マス）を配置する枠をクリックしてください。`;
                    } else {
                        const selected = departureBoardSelectedData[item];
                        document.getElementById(
                            "departureBoardLayoutPosition"
                        ).textContent =
                            `${departureBoardItemNames[item]}「${selected.name}」（${width}マス）を配置する枠をクリックしてください。`;
                    }
                }
            }
            widthOutput.textContent = `${newWidth}マス`;
            clearDepartureBoardError();
            renderDepartureBoardLayoutGrid();
            renderDepartureBoard();
        });
        const colorLabel = document.createElement("label");
        colorLabel.classList.add("departureBoardColorLabel");
        colorLabel.textContent = "文字色 ";
        const colorInput = document.createElement("input");
        colorInput.type = "color";
        colorInput.value = selectedPlacedItem?.color ?? settings.color ?? "#ffffff";
        colorInput.classList.add("departureBoardColorInput");
        colorLabel.appendChild(colorInput);
        colorInput.addEventListener("input", () => {
            if (selectedPlacedItem) {
                selectedPlacedItem.color = colorInput.value;
            } else {
                settings.color = colorInput.value;
            }
            renderDepartureBoardLayoutGrid();
            renderDepartureBoard();
        });
        const backgroundColorLabel = document.createElement("label");
        backgroundColorLabel.classList.add("departureBoardColorLabel");
        backgroundColorLabel.textContent = "背景色 ";
        const backgroundColorInput = document.createElement("input");
        backgroundColorInput.type = "color";
        backgroundColorInput.value = selectedPlacedItem?.backgroundColor ?? settings.backgroundColor ?? "#000000";
        backgroundColorInput.classList.add("departureBoardBackgroundColorInput");
        backgroundColorLabel.appendChild(backgroundColorInput);
        backgroundColorInput.addEventListener("input", () => {
            if (selectedPlacedItem) {
                selectedPlacedItem.backgroundColor = backgroundColorInput.value;
            } else {
                settings.backgroundColor = backgroundColorInput.value;
            }
            renderDepartureBoardLayoutGrid();
            renderDepartureBoard();
        });
        const languageLabel = document.createElement("label");
        languageLabel.classList.add("departureBoardLanguageLabel");
        languageLabel.textContent = "言語 ";
        const languageInput = document.createElement("select");
        languageInput.innerHTML = `
            <option value="default">表示枠のデフォルト</option>
            <option value="ja">日本語固定</option>
            <option value="en">英語固定</option>
            <option value="auto">自動切り替え</option>
        `;
        languageInput.value =
            selectedPlacedItem?.language ??
            settings.language ??
            "default";
        languageLabel.appendChild(languageInput);
        languageInput.addEventListener("change", () => {
            if (selectedPlacedItem) {
                selectedPlacedItem.language = languageInput.value;
            } else {
                settings.language = languageInput.value;
            }
            renderDepartureBoard();
            scheduleDepartureBoardAutoLanguage();
        });
        const blinkLabel = document.createElement("label");
        blinkLabel.classList.add("departureBoardBlinkLabel");
        const blinkInput = document.createElement("input");
        blinkInput.type = "checkbox";
        blinkInput.checked = Boolean(
            selectedPlacedItem?.blink ??
            settings.blink ??
            false
        );
        blinkLabel.appendChild(blinkInput);
        blinkLabel.append(" 点滅");
        blinkInput.addEventListener("change", () => {
            if (selectedPlacedItem) {
                selectedPlacedItem.blink = blinkInput.checked;
            } else {
                settings.blink = blinkInput.checked;
            }
            renderDepartureBoard();
        });
        const deleteButton = document.createElement("button");
        deleteButton.textContent = "×";
        deleteButton.classList.add("departureBoardDeleteButton");
        deleteButton.addEventListener("mouseenter", () => {
            tooltip.classList.add("show");
        });
        deleteButton.addEventListener("mouseleave", () => {
            tooltip.classList.remove("show");
        });
        const tooltip = document.createElement("span");
        tooltip.textContent = `${departureBoardItemNames[item]}を削除する`;
        tooltip.classList.add("departureBoardTooltip");
        deleteButton.appendChild(tooltip);
        deleteButton.dataset.tooltip =`${departureBoardItemNames[item]}を削除する`;
        deleteButton.addEventListener("click", () => {
            if (departureBoardItems.length > 0) {
                document.getElementById("departureBoardSelectedItemsLabel").hidden = false;
            } else {
                document.getElementById("departureBoardSelectedItemsLabel").hidden = true;
            }
            removeDepartureBoardItem(item);
        });
        itemElement.draggable = true;
        itemElement.dataset.item = item;
        itemElement.appendChild(name);
        itemElement.appendChild(settingsArea);
        if (item !== "approach") {
            settingsArea.appendChild(widthLabel);
        }
        settingsArea.appendChild(colorLabel);
        settingsArea.appendChild(backgroundColorLabel);
        settingsArea.appendChild(languageLabel);
        settingsArea.appendChild(blinkLabel);
        itemElement.appendChild(deleteButton);
        container.appendChild(itemElement);
    });
}

function removeDepartureBoardItem(item) {
    const index = departureBoardItems.indexOf(item);
    if (index === -1) return;
    departureBoardItems.splice(index, 1);
    delete departureBoardSelectedData[item];
    renderDepartureBoardItems();
    renderDepartureBoardOptionGroups();
    renderDepartureBoard();
}

let draggedDepartureBoardItem = null;

const selectedItems = document.getElementById(
    "departureBoardSelectedItems"
);

selectedItems.addEventListener("pointerdown", event => {
    const control = event.target.closest(
        "input, textarea, select, button, label"
    );
    if (!control) return;
    const item = control.closest(".departureBoardSelectedItem");
    if (!item) return;
    item.draggable = false;
    item.dataset.dragDisabled = "true";
});

function restoreDepartureBoardDragging() {
    selectedItems.querySelectorAll(
        '.departureBoardSelectedItem[data-drag-disabled="true"]'
    ).forEach(item => {
        item.draggable = true;
        delete item.dataset.dragDisabled;
    });
}

document.addEventListener("pointerup", restoreDepartureBoardDragging);
document.addEventListener("pointercancel", restoreDepartureBoardDragging);

selectedItems.addEventListener("dragstart", event => {
    const item = event.target.closest(".departureBoardSelectedItem");
    if (!item) return;
    if (item.dataset.dragDisabled === "true") {
        event.preventDefault();
        return;
    }
    draggedDepartureBoardItem = item.dataset.item;
    item.classList.add("is-dragging");
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", draggedDepartureBoardItem);
});

selectedItems.addEventListener("dragover", event => {
    event.preventDefault();

    const target = event.target.closest(".departureBoardSelectedItem");

    selectedItems.querySelectorAll(".drag-over").forEach(item => {
        item.classList.remove("drag-over");
    });

    if (
        !target ||
        target.dataset.item === draggedDepartureBoardItem
    ) {
        return;
    }

    target.classList.add("drag-over");

    event.dataTransfer.dropEffect = "move";
});

selectedItems.addEventListener("drop", event => {
    event.preventDefault();

    const target = event.target.closest(".departureBoardSelectedItem");

    if (!target || !draggedDepartureBoardItem) return;

    const fromIndex = departureBoardItems.indexOf(
        draggedDepartureBoardItem
    );

    const toIndex = departureBoardItems.indexOf(
        target.dataset.item
    );

    if (fromIndex === -1 || toIndex === -1) return;

    const [item] = departureBoardItems.splice(fromIndex, 1);

    departureBoardItems.splice(toIndex, 0, item);

    renderDepartureBoardItems();

    draggedDepartureBoardItem = null;
});

selectedItems.addEventListener("dragend", () => {
    selectedItems.querySelectorAll(
        ".is-dragging, .drag-over"
    ).forEach(item => {
        item.classList.remove("is-dragging", "drag-over");
    });

    draggedDepartureBoardItem = null;
});

function showDepartureBoardError(message) {
    const error = document.getElementById("departureBoardError");
    error.textContent = message;
    error.hidden = false;
}

function showFrameSizeError(message) {
    const error = document.getElementById("departureBoardFrameSizeError");
    error.textContent = message;
    error.hidden = false;
}

function clearDepartureBoardError() {
    const error = document.getElementById("departureBoardError");
    error.textContent = "";
    error.hidden = true;
    const error2 = document.getElementById("departureBoardFrameSizeError");
    error2.textContent = "";
    error2.hidden = true;
}

function getDepartureBoardTotalWidth(excludeItem = null) {
    return departureBoardItems.reduce((total, item) => {
        if (item === excludeItem) return total;
        return total + departureBoardItemSettings[item].widthUnits;
    }, 0);
}

async function loadDepartureBoardFont() {
    try {
        const response = await fetch("fonts/font_E233.json");
        if (!response.ok) {
            throw new Error("フォントファイルを読み込めませんでした");
        }
        departureBoardFontData = await response.json();
    } catch (error) {
        console.error("発車標フォントの読み込みに失敗:", error);
    }
}

function departureBoardTextToMatrix16(char) {
    const data = departureBoardFontData[char];
    if (!data) {
        return Array.from({ length: 16 }, () =>
            Array(16).fill(false)
        );
    }
    const matrix = [];
    for (let y = 0; y < 16; y++) {
        matrix.push(
            data
                .slice(y * 16, y * 16 + 16)
                .map(value => value === 1)
        );
    }
    return matrix;
}

function drawDepartureBoardText(text, startX, startY, color) {
    const canvas = document.getElementById("led");
    const ctx = canvas.getContext("2d");
    radius = 2.5;
    pitch = 6;

    for (let charIndex = 0; charIndex < text.length; charIndex++) {
        const charMatrix = departureBoardTextToMatrix16(text[charIndex]);

        for (let y = 0; y < 16; y++) {
            for (let x = 0; x < 16; x++) {
                if (!charMatrix[y][x]) continue;
                drawLEDCircle(
                    ctx,
                    startX + charIndex * 16 + x,
                    startY + y,
                    color,
                    false
                );
            }
        }
    }
}

function drawDepartureBoardRow(rowData, startY) {
    let x = 0;
    for (const item of departureBoardItems) {
        const settings = departureBoardItemSettings[item];
        const text = rowData[item];
        if (!text) {
            x += settings.widthUnits * 16;
            continue;
        }
        const width = settings.widthUnits * 16;
        const color = {
            r: parseInt(settings.color.slice(1, 3), 16),
            g: parseInt(settings.color.slice(3, 5), 16),
            b: parseInt(settings.color.slice(5, 7), 16)
        };
        const ctx = document.getElementById("led").getContext("2d");
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, startY, width, 16);
        ctx.clip();
        drawDepartureBoardText(text, x, startY, color);
        ctx.restore();
        x += width;
    }
}

function departureBoardDataToMatrix(data) {
    const matrix = [];
    for (let y = 0; y < 16; y++) {
        matrix.push(
            data.slice(y * 16, y * 16 + 16)
                .map(value => value === 1)
        );
    }
    return matrix;
}

async function loadDepartureBoardCategory(item) {
    const path = departureBoardCategoryPaths[item];
    if (!path) return;
    const response = await fetch(path);
    if (!response.ok) {
        throw new Error(`${path} の読み込みに失敗しました`);
    }
    const json = await response.json();
    const category = Array.isArray(json.categories)
        ? json.categories[0]
        : json;
    const entries = Array.isArray(category)
        ? category
        : category?.items;
    if (!Array.isArray(entries)) {
        throw new Error(`${path} に候補一覧がありません`);
    }
    departureBoardCatalog[item] = entries;
}

function renderDepartureBoardItemButtons() {
    const container = document.getElementById(
        "departureBoardItemButtons"
    );
    container.innerHTML = "";
    for (const item of Object.keys(departureBoardCategoryPaths)) {
        const button = document.createElement("button");
        button.textContent = departureBoardItemNames[item];
        button.dataset.item = item;
        container.appendChild(button);
    }
}

document.getElementById("departureBoardItemButtons").addEventListener("click", event => {
    const button = event.target.closest("button[data-item]");
    if (!button) return;

    addDepartureBoardItem(button.dataset.item);
});

document.getElementById("departureBoardOptionGroups").addEventListener("click", event => {
    const button = event.target.closest("button[data-item][data-id]");
    if (!button) return;
    const item = button.dataset.item;
    const id = button.dataset.id;
    const entry = departureBoardCatalog[item]
        .find(entry => entry.id === id);
    if (!entry) return;
    departureBoardSelectedData[item] = entry;
    departureBoardSelectedPlacedItem = null;
    departureBoardActivePlacementItem = item;
    const widthText = getDepartureBoardItemWidthLabel(item);
    document.getElementById(
        "departureBoardLayoutPosition"
    ).textContent =
        `${departureBoardItemNames[item]}「${entry.name}」（${widthText}）を配置する場所をクリックしてください。`;
    departureBoardSelectedData[item] = entry;
    departureBoardSelectedPlacedItem = null;
    departureBoardActivePlacementItem = item;
    renderDepartureBoardItems();
    render();
    document.querySelectorAll(
        "#departureBoardOptionGroups button[data-item]"
    ).forEach(option => {
        if (option.dataset.item === item) {
            option.classList.toggle(
                "selected",
                option.dataset.id === id
            );
        }
    });
});


function renderDepartureBoardOptionGroups() {
    const container = document.getElementById(
        "departureBoardOptionGroups"
    );
    container.innerHTML = "";
    for (const item of departureBoardItems) {
        const data = departureBoardCatalog[item] ?? [];
        const optionGroup = document.createElement("div");
        optionGroup.className = "optionGroup";
        const header = document.createElement("div");
        header.className = "groupHeader";
        header.textContent = "▸ " + departureBoardItemNames[item];
        const groupContainer = document.createElement("div");
        groupContainer.className = "groupButtons";
        groupContainer.hidden = true;
        header.addEventListener("click", () => {
            groupContainer.hidden = !groupContainer.hidden;
            header.textContent =
                (groupContainer.hidden ? "▸ " : "▾ ")
                + departureBoardItemNames[item];
        });
        optionGroup.appendChild(header);
        optionGroup.appendChild(groupContainer);
        if (item === "time") {
            const timeSettings = document.createElement("div");
            timeSettings.className = "departureBoardTimeSettings";
            const timeLabel = document.createElement("label");
            timeLabel.textContent = "時間設定:";
            const hourInput = document.createElement("input");
            hourInput.type = "number";
            hourInput.min = "0";
            hourInput.max = "23";
            hourInput.step = "1";
            hourInput.value = "12";
            hourInput.className = "departureBoardHourInput";
            timeLabel.appendChild(hourInput);
            const colon = document.createElement("span");
            colon.textContent = ":";
            const minuteInput = document.createElement("input");
            minuteInput.type = "number";
            minuteInput.min = "0";
            minuteInput.max = "59";
            minuteInput.step = "1";
            minuteInput.value = "34";
            minuteInput.className = "departureBoardMinuteInput";
            timeSettings.appendChild(timeLabel);
            timeSettings.appendChild(colon);
            timeSettings.appendChild(minuteInput);
            const placeButton = document.createElement("button");
            placeButton.type = "button";
            placeButton.textContent = "この時刻で配置する";
            placeButton.className = "departureBoardTimePlaceButton";
            placeButton.addEventListener("click", () => {
                departureBoardActivePlacementItem = item;
                departureBoardSelectedPlacedItem = null;
                document.querySelectorAll(
                    "#departureBoardOptionGroups .groupButtons button"
                ).forEach(button => {
                    button.classList.remove("selected");
                });
                placeButton.classList.add("selected");
                updateTimePlacementText();
                clearDepartureBoardError();
            });
            const timeSettingsError = document.createElement("p");
            timeSettingsError.className = "departureBoardTimeError";
            timeSettingsError.hidden = true;
            timeSettingsError.setAttribute("role", "alert");
            function validateTime() {
                const hour = hourInput.valueAsNumber;
                const minute = minuteInput.valueAsNumber;
                if (
                    (!Number.isInteger(hour) ||
                    hour < 0 ||
                    hour > 23) && 
                    (!Number.isInteger(minute) ||
                    minute < 0 ||
                    minute > 59)
                ) {
                    timeSettingsError.textContent =
                        "時は0〜23、分は0～59の整数でそれぞれ入力してください。";
                    timeSettingsError.hidden = false;
                } else if (
                    !Number.isInteger(hour) ||
                    hour < 0 ||
                    hour > 23
                ) {
                    timeSettingsError.textContent =
                        "時は0〜23の整数で入力してください。";
                    timeSettingsError.hidden = false;
                } else if (
                    !Number.isInteger(minute) ||
                    minute < 0 ||
                    minute > 59
                ) {
                    timeSettingsError.textContent =
                        "分は0〜59の整数で入力してください。";
                    timeSettingsError.hidden = false;
                } else {
                    const targetClock =
                    departureBoardSelectedPlacedItem?.item === "time"
                        ? departureBoardSelectedPlacedItem
                        : null;
                if (targetClock) {
                    targetClock.time = {
                        hour,
                        minute
                    };
                } else {
                    departureBoardTime = {
                        hour,
                        minute
                    };
                }
                timeSettingsError.hidden = true;
                renderDepartureBoardLayoutGrid();
                renderDepartureBoard();
                }
            }
            hourInput.addEventListener("input", () => {
                validateTime();
                if (departureBoardActivePlacementItem === "time") {
                    updateTimePlacementText();
                }
            });
            minuteInput.addEventListener("input", () => {
                validateTime();
                if (departureBoardActivePlacementItem === "time") {
                    updateTimePlacementText();
                }
            });
            groupContainer.appendChild(timeSettings);
            groupContainer.appendChild(timeSettingsError);
            groupContainer.appendChild(placeButton);
        } else {
            if (data.length === 0) {
                const message = document.createElement("p");
                message.textContent = "候補データがありません";
                groupContainer.appendChild(message);
            } else {
                data.forEach(entry => {
                    const button = document.createElement("button");
                    button.textContent = entry.name;
                    button.dataset.item = item;
                    button.dataset.id = entry.id;
                    button.addEventListener("click", () => {
                        departureBoardSelectedData[item] = entry;
                        departureBoardActivePlacementItem = item;
                        departureBoardSelectedPlacedItem = null;
                        document.querySelectorAll(
                            "#departureBoardOptionGroups .groupButtons button"
                        ).forEach(button => {
                            button.classList.remove("selected");
                        });
                        button.classList.add("selected");
                        const widthText = getDepartureBoardItemWidthLabel(item);
                        document.getElementById(
                            "departureBoardLayoutPosition"
                        ).textContent =
                            `${departureBoardItemNames[item]}「${entry.name}」（${widthText}）を配置する枠をクリックしてください。`;
                    });

                    groupContainer.appendChild(button);
                });
            }
        }
        container.appendChild(optionGroup);
    }
}

function updateTimePlacementText() {
    const hourInput = document.querySelector(
        ".departureBoardHourInput"
    );
    const minuteInput = document.querySelector(
        ".departureBoardMinuteInput"
    );
    const timeText =
        `${hourInput.value}:` +
        `${String(minuteInput.value).padStart(2, "0")}`;
    const width =
        departureBoardItemSettings["time"].widthUnits;
    document.getElementById(
        "departureBoardLayoutPosition"
    ).textContent =
        `時刻「${timeText}」（${width}マス）を配置する枠をクリックしてください。`;
}

function renderDepartureBoard() {
    const matrixWidth = departureBoardFrameWidth * 16;
    const matrixHeight = departureBoardFrameHeight * 16;
    const matrix = Array.from({ length: matrixHeight }, () =>
        Array.from({ length: matrixWidth }, () => ({
            r: 0,
            g: 0,
            b: 0
        }))
    );
    for (const placed of departureBoardPlacedItems) {
        const item = placed.item;
        const isApproach = item === "approach";
        const units = getDepartureBoardPlacedItemWidth(placed);
        const fieldWidth = units * 16;
        const bitmapUnits = isApproach ? 8 : units;
        const offsetX = placed.x * 16;
        const offsetY = placed.y * 16;
        const selected = placed.data;
        const itemLanguage =
            getDepartureBoardPlacedItemLanguage(placed);
        const bitmap =
            selected?.variants?.[itemLanguage]?.[String(bitmapUnits)] ??
            selected?.variants?.ja?.[String(bitmapUnits)] ??
            selected?.variants?.en?.[String(bitmapUnits)];
        const match = /^#([0-9a-f]{6})$/i.exec(
            placed.color || "#ffffff"
        );
        const color = match
            ? {
                r: parseInt(match[1].slice(0, 2), 16),
                g: parseInt(match[1].slice(2, 4), 16),
                b: parseInt(match[1].slice(4, 6), 16)
            }
            : { r: 255, g: 255, b: 255 };
        const backgroundMatch = /^#([0-9a-f]{6})$/i.exec(
            placed.backgroundColor || "#000000"
        );
        const backgroundColor = backgroundMatch
            ? {
                r: parseInt(backgroundMatch[1].slice(0, 2), 16),
                g: parseInt(backgroundMatch[1].slice(2, 4), 16),
                b: parseInt(backgroundMatch[1].slice(4, 6), 16)
            }
            : { r: 0, g: 0, b: 0 };
        for (let y = 0; y < 16; y++) {
            for (let x = 0; x < fieldWidth; x++) {
                const ledX = offsetX + x;
                const ledY = offsetY + y;
                if (
                    ledX >= 0 && ledX < matrixWidth &&
                    ledY >= 0 && ledY < matrixHeight
                ) {
                    if (isApproach && x >= 128) {
                        matrix[ledY][ledX] = {
                            r: 0,
                            g: 0,
                            b: 0
                        };
                    } else {
                        matrix[ledY][ledX] = { ...backgroundColor };
                    }
                }
            }
        }
        if (
            placed.blink &&
            !isDepartureBoardBlinkOn()
        ) {
            continue;
        }
        if (item === "time") {
            drawDepartureBoardTime(matrix, placed, color);
            continue;
        }
        if (
            bitmap?.encoding === "1bit" &&
            Array.isArray(bitmap.data)
        ) {
            const imageWidthLimit = isApproach
                ? 128
                : fieldWidth;

            const imageWidth = Math.min(
                Number(bitmap.width) || imageWidthLimit,
                imageWidthLimit,
                fieldWidth
            );
            const imageHeight = Math.min(
                Number(bitmap.height) || 16,
                16
            );
            for (let y = 0; y < imageHeight; y++) {
                const row = bitmap.data[y];
                if (typeof row !== "string") continue;
                for (let x = 0; x < imageWidth; x++) {
                    if (row[x] !== "1") continue;
                    const ledX = offsetX + x;
                    const ledY = offsetY + y;
                    if (
                        ledX >= 0 &&
                        ledX < matrixWidth &&
                        ledY >= 0 &&
                        ledY < matrixHeight
                    ) {
                        matrix[ledY][ledX] = { ...color };
                    }
                }
            }
        }
    }
    currentMatrix = matrix;
    drawDepartureBoardMatrix(matrix);
    scheduleDepartureBoardBlink();
}

function drawDepartureBoardMatrix(matrix) {
    targetCtx = ctx;
    targetCtx.fillStyle = "black";
    targetCtx.fillRect(0, 0, sizeLed.width, sizeLed.height);
    for (let y = 0; y < departureBoardFrameHeight * 16; y++) {
        for (let x = 0; x < departureBoardFrameWidth * 16; x++) {
            const p = matrix[y][x];
            drawLEDCircle(targetCtx, x, y, {
                r: p?.r ?? 0,
                g: p?.g ?? 0,
                b: p?.b ?? 0
            });
        }
    }
}

function renderDepartureBoardLayoutGrid() {
    const container = document.getElementById(
        "departureBoardLayoutGrid"
    );
    container.style.gridTemplateColumns = `repeat(${departureBoardFrameWidth}, 80px)`;
    container.style.gridTemplateRows = `repeat(${departureBoardFrameHeight}, 80px)`;
    container.innerHTML = "";
    for (let y = 0; y < departureBoardFrameHeight; y++) {
        let x = 0;
        while (x < departureBoardFrameWidth) {
            const placed = departureBoardPlacedItems.find(
                item => item.x === x && item.y === y
            );
            if (placed) {
                const width = getDepartureBoardPlacedItemWidth(placed);
                const selected = placed.data;
                const block = document.createElement("div");
                block.style.color = placed.color || "#ffffff";
                const background = placed.backgroundColor || "#000000";
                block.style.backgroundColor = background;
                block.style.borderColor = getDepartureBoardBorderColor(background);
                block.classList.add(
                    "departureBoardLayoutPlacedItem"
                );
                if (placed === departureBoardSelectedPlacedItem) {
                    block.classList.add("is-selected");
                    block.style.backgroundColor = adjustColorBrightness(background, 20);
                }
                block.style.gridColumn =
                    `${x + 1} / span ${width}`;
                block.style.gridRow = String(y + 1);
                const label = document.createElement("span");
                label.classList.add(
                    "departureBoardLayoutPlacedItemLabel"
                );
                const displayName = placed.item === "time"
                    ? `${placed.time?.hour ?? 12}:${String(placed.time?.minute ?? 34).padStart(2, "0")}`
                    : selected?.name ?? "";
                label.textContent =
                    `${departureBoardItemNames[placed.item]}：${displayName}`;
                block.appendChild(label);
                const deleteButton = document.createElement("button");
                deleteButton.type = "button";
                deleteButton.textContent = "×";
                deleteButton.classList.add(
                    "departureBoardLayoutPlacedItemDelete"
                );
                deleteButton.title = "配置を削除";
                deleteButton.addEventListener("click", event => {
                    event.stopPropagation();
                    const index =
                        departureBoardPlacedItems.indexOf(placed);
                    if (index !== -1) {
                        departureBoardPlacedItems.splice(index, 1);
                    }
                    if (departureBoardSelectedPlacedItem === placed) {
                        departureBoardSelectedPlacedItem = null;
                    }
                    clearDepartureBoardError();
                    document.getElementById(
                        "departureBoardLayoutPosition"
                    ).textContent = "配置を削除しました。";
                    renderDepartureBoardItems();
                    renderDepartureBoard();
                    renderDepartureBoardLayoutGrid();
                });
                block.appendChild(deleteButton);
                block.addEventListener("click", () => {
                    if (departureBoardSelectedPlacedItem === placed) {
                        departureBoardSelectedPlacedItem = null;
                        document.getElementById(
                            "departureBoardLayoutPosition"
                        ).textContent = "移動選択を解除しました。";
                    } else {
                        departureBoardSelectedPlacedItem = placed;
                        departureBoardActivePlacementItem = null;
                        document.getElementById("departureBoardError").hidden = true;
                        const width = getDepartureBoardPlacedItemWidth(placed);
                        const widthText = getDepartureBoardItemWidthLabel(placed.item);
                        const displayName = placed.item === "time"
                            ? `時刻「${placed.time?.hour ?? 12}:${String(placed.time?.minute ?? 34).padStart(2, "0")}」`
                            : `「${placed.data?.name ?? ""}」`;
                        document.getElementById(
                            "departureBoardLayoutPosition"
                        ).textContent =
                            `${departureBoardItemNames[placed.item]}${displayName}（${widthText}）を選択中。移動先をクリックして移動するか、下の選択中の項目から設定を変更してください。`;
                    }
                    renderDepartureBoardItems();
                    renderDepartureBoard();
                    renderDepartureBoardLayoutGrid();
                    updateDepartureBoardTimeInputs();
                });
                container.appendChild(block);
                x += width;
                continue;
            }
            const cell = document.createElement("button");
            cell.type = "button";
            cell.classList.add("departureBoardLayoutCell");
            cell.dataset.x = x;
            cell.dataset.y = y;
            cell.style.gridColumn = String(x + 1);
            cell.style.gridRow = String(y + 1);
            cell.title = `${x + 1}列目・${y + 1}段目`;
            cell.addEventListener("click", () => {
                const cellX = Number(cell.dataset.x);
                const cellY = Number(cell.dataset.y);
                if (departureBoardSelectedPlacedItem) {
                    moveDepartureBoardItemAt(cellX, cellY);
                } else {
                    placeDepartureBoardItemAt(cellX, cellY);
                }
            });
            container.appendChild(cell);
            x++;
        }
    }
}

function adjustColorBrightness(color, amount = 20) {
    const hex = color.replace("#", "");
    const r = Math.min(255, parseInt(hex.substring(0, 2), 16) + amount);
    const g = Math.min(255, parseInt(hex.substring(2, 4), 16) + amount);
    const b = Math.min(255, parseInt(hex.substring(4, 6), 16) + amount);
    return `rgb(${r}, ${g}, ${b})`;
}

function getDepartureBoardBorderColor(background) {
    const hex = background.replace("#", "");
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    const brightness =
        (r * 299 + g * 587 + b * 114) / 1000;
    return brightness >= 128 ? "#777777" : "#aaaaaa";
}

function placeDepartureBoardItemAt(x, y) {
    const item = departureBoardActivePlacementItem;
    const position = document.getElementById(
        "departureBoardLayoutPosition"
    );
    if (!item) {
        position.textContent =
            "先に項目と内容を選択してください。";
        return;
    }
    const isTime = item === "time";
    const isApproach = item === "approach";
    const selected = isTime
        ? null
        : departureBoardSelectedData[item];
    const settings = departureBoardItemSettings[item];
    if (!isTime && !selected) {
        position.textContent =
            "項目の内容を選択してください。";
        return;
    }
    if (isApproach) {
        x = 0;
    }
    const width = isApproach
        ? departureBoardFrameWidth
        : Number(settings?.widthUnits) || 1;
    if (x + width > departureBoardFrameWidth) {
        showDepartureBoardError(
            "配置する項目が右端からはみ出します。"
        );
        return;
    }
    const overlaps = departureBoardPlacedItems.some(placed => {
        const otherWidth =
            getDepartureBoardPlacedItemWidth(placed);
        return (
            placed.y === y &&
            x < placed.x + otherWidth &&
            x + width > placed.x
        );
    });
    if (overlaps) {
        showDepartureBoardError(
            "ほかの項目と配置位置が重なっています。"
        );
        return;
    }
    const placed = {
        item: item,
        x: x,
        y: y,
        data: selected,
        widthUnits: width,
        color: settings?.color || "#ffffff",
        backgroundColor: settings?.backgroundColor || "#000000",
        language: settings?.language || "default",
        time: isTime ? { ...departureBoardTime } : null,
        blink: settings?.blink ?? false
    };
    departureBoardPlacedItems.push(placed);
    departureBoardActivePlacementItem = null;
    document.querySelectorAll(
        "#departureBoardOptionGroups .groupButtons button",
        ".departureBoardTimePlaceButton"
    ).forEach(button => {
        button.classList.remove("selected");
    });
    clearDepartureBoardError();
    const widthText = isApproach
        ? "枠幅いっぱい"
        : `${width}マス`;
    if (isTime) {
        const timeText =
            `${placed.time.hour}:` +
            `${String(placed.time.minute).padStart(2, "0")}`;

        position.textContent =
            `時刻「${timeText}」（${widthText}）を配置しました。`;
    } else {
        position.textContent =
            `${departureBoardItemNames[item]}「${selected.name}」（${widthText}）を配置しました。`;
    }

    renderDepartureBoardLayoutGrid();
    renderDepartureBoard();
}

function moveDepartureBoardItemAt(x, y) {
    const placed = departureBoardSelectedPlacedItem;
    if (!placed) return;
    if (placed.item === "approach") {
        x = 0;
    }
    const width = getDepartureBoardPlacedItemWidth(placed);
    if (x + width > departureBoardFrameWidth) {
        showDepartureBoardError(
            "移動先が右端からはみ出します。"
        );
        return;
    }
    const overlaps = departureBoardPlacedItems.some(other => {
        if (other === placed) return false;
        const otherWidth =
            getDepartureBoardPlacedItemWidth(other);
        return (
            other.y === y &&
            x < other.x + otherWidth &&
            x + width > other.x
        );
    });
    if (overlaps) {
        showDepartureBoardError(
            "移動先にほかの項目が配置されています。"
        );
        return;
    }
    placed.x = x;
    placed.y = y;
    placed.widthUnits = width;
    departureBoardSelectedPlacedItem = null;
    clearDepartureBoardError();
    document.getElementById(
        "departureBoardLayoutPosition"
    ).textContent = "項目を移動しました。";
    renderDepartureBoardLayoutGrid();
    renderDepartureBoardItems();
    renderDepartureBoard();
}

function drawDepartureBoardTimeGlyph(
    matrix,
    glyph,
    x,
    y,
    color,
    fallbackWidth
) {
    const width = Number(glyph?.width) || fallbackWidth;
    if (!Array.isArray(glyph?.rows)) {
        return width;
    }
    for (let py = 0; py < 16; py++) {
        const row = glyph.rows[py];
        if (typeof row !== "string") continue;
        for (let px = 0; px < width; px++) {
            if (row[px] !== "1") continue;
            const ledX = x + px;
            const ledY = y + py;
            if (
                ledX >= 0 &&
                ledX < departureBoardFrameWidth * 16 &&
                ledY >= 0 &&
                ledY < departureBoardFrameHeight * 16
            ) {
                matrix[ledY][ledX] = { ...color };
            }
        }
    }
    return width;
}


function drawDepartureBoardTime(matrix, placed, color) {
    const font = departureBoardTimeFont;
    if (!font || !placed) return;
    const units = Number(placed.widthUnits) || 1;
    const time = placed.time ?? departureBoardTime;
    const hour = Number(time.hour);
    const minuteNumber = Number(time.minute);
    if (
        !Number.isInteger(hour) ||
        hour < 0 ||
        hour > 23 ||
        !Number.isInteger(minuteNumber) ||
        minuteNumber < 0 ||
        minuteNumber > 59
    ) {
        return;
    }
    const minute = String(minuteNumber).padStart(2, "0");
    const offsetX = placed.x * 16;
    const offsetY = placed.y * 16;
    if (units === 2) {
        const characters = font["2"]?.characters;
        if (!characters) return;
        let x = offsetX;
        x += 1;
        if (hour < 10) {
            x += 7;
        }
        const text = String(hour) + ":" + minute;
        for (const char of text) {
            const glyph = characters[char];
            const fallbackWidth = char === ":" ? 3 : 7;
            x += drawDepartureBoardTimeGlyph(
                matrix,
                glyph,
                x,
                offsetY,
                color,
                fallbackWidth
            );
        }
        return;
    }
    if (units === 3 || units === 4) {
        const timeFont = font[String(units)];
        if (!timeFont) return;
        const glyphWidth = units === 3 ? 22 : 30;
        const glyphs = [
            {
                glyph: timeFont.hours?.[String(hour)],
                fallbackWidth: glyphWidth
            },
            {
                glyph: timeFont.colon?.[":"],
                fallbackWidth: 4
            },
            {
                glyph: timeFont.minutes?.[minute],
                fallbackWidth: glyphWidth
            }
        ];
        const totalWidth = glyphs.reduce(
            (sum, entry) =>
                sum + (Number(entry.glyph?.width) || entry.fallbackWidth),
            0
        );
        let cursorX =
            offsetX + Math.floor((units * 16 - totalWidth) / 2);
        for (const entry of glyphs) {
            const width = drawDepartureBoardTimeGlyph(
                matrix,
                entry.glyph,
                cursorX,
                offsetY,
                color,
                entry.fallbackWidth
            );
            cursorX += width;
        }
    }
}

async function loadDepartureBoardTimeFont() {
    try {
        const response = await fetch(
            "fonts/font_departureBoardTime.json"
        );
        if (!response.ok) {
            throw new Error("時刻フォントを読み込めませんでした");
        }
        departureBoardTimeFont = await response.json();
    } catch (error) {
        console.error(error);
    }
}

function updateDepartureBoardTimeInputs() {
    const selectedClock =
        departureBoardSelectedPlacedItem?.item === "time"
            ? departureBoardSelectedPlacedItem
            : null;
    const time = selectedClock?.time ?? departureBoardTime;
    const hourInput = document.querySelector(
        "#departureBoardOptionGroups .departureBoardHourInput"
    );
    const minuteInput = document.querySelector(
        "#departureBoardOptionGroups .departureBoardMinuteInput"
    );
    if (hourInput) {
        hourInput.value = String(time.hour);
    }
    if (minuteInput) {
        minuteInput.value = String(time.minute);
    }
}

document.getElementById("departureBoardFrameWidth").addEventListener("change", updateDepartureBoardFrameSize);
document.getElementById("departureBoardFrameHeight").addEventListener("change", updateDepartureBoardFrameSize);
document.getElementById("departureBoardFrameWidth").addEventListener("input", checkFrameSize);
document.getElementById("departureBoardFrameHeight").addEventListener("input", checkFrameSize);
function checkFrameSize() {
    const widthInput = document.getElementById(
        "departureBoardFrameWidth"
    );
    const heightInput = document.getElementById(
        "departureBoardFrameHeight"
    );
    const width = Number(widthInput.value);
    const height = Number(heightInput.value);
    if (
        !Number.isInteger(width) ||
        width < 8 ||
        width > 27 ||
        !Number.isInteger(height) ||
        height < 1 ||
        height > 3
    ) {
        showFrameSizeError(
            "横マス数は8～27、縦マス数は1～3の整数で指定してください。"
        );
    } else {
        clearDepartureBoardError();
    }
}

function updateDepartureBoardFrameSize() {
    const widthInput = document.getElementById(
        "departureBoardFrameWidth"
    );
    const heightInput = document.getElementById(
        "departureBoardFrameHeight"
    );
    const width = Number(widthInput.value);
    const height = Number(heightInput.value);
    if (
        !Number.isInteger(width) ||
        width < 8 ||
        width > 27 ||
        !Number.isInteger(height) ||
        height < 1 ||
        height > 3
    ) {
        showFrameSizeError(
            "横マス数は8～27、縦マス数は1～3の整数で指定してください。"
        );
        return;
    }
    const outOfFrame = departureBoardPlacedItems.some(placed => {
        const itemWidth = getDepartureBoardPlacedItemWidth(
            placed,
            width
        );
        return (
            placed.x + itemWidth > width ||
            placed.y >= height
        );
    });
    if (outOfFrame) {
        showDepartureBoardError(
            "配置済みの項目が枠からはみ出すため、サイズを変更できません。"
        );

        widthInput.value = departureBoardFrameWidth;
        heightInput.value = departureBoardFrameHeight;
        return;
    }
    departureBoardFrameWidth = width;
    departureBoardFrameHeight = height;
    if (departureBoardItemSettings.approach) {
        departureBoardItemSettings.approach.widthUnits = width;
    }
    const activeDisplay = getActiveDepartureBoardDisplay();
    activeDisplay.width = width;
    activeDisplay.height = height;
    resizeDepartureBoardCanvasForActiveDisplay();
    clearDepartureBoardError();
    renderDepartureBoardLayoutGrid();
    renderDepartureBoard();
    render();
}

function getActiveDepartureBoardDisplay() {
    return departureBoardDisplays.find(
        display => display.id === departureBoardActiveDisplayId
    ) ?? departureBoardDisplays[0];
}

function getDepartureBoardOrdinal(index) {
    const numerals = [
        "一", "二", "三", "四", "五",
        "六", "七", "八", "九", "十"
    ];
    return `${numerals[index] ?? index + 1}表示目`;
}

function activateDepartureBoardDisplay(displayId, options = {}) {
    if (!options.fromPlayback) {
        stopDepartureBoardDisplayPlayback(false);
    }
    const display = departureBoardDisplays.find(
        item => item.id === displayId
    );
    if (!display) return;
    departureBoardActiveDisplayId = display.id;
    display.blinkCycleStart = Date.now();
    departureBoardPlacedItems = display.placedItems;
    departureBoardFrameWidth = display.width;
    departureBoardFrameHeight = display.height;
    departureBoardSelectedPlacedItem = null;
    departureBoardActivePlacementItem = null;
    const widthInput = document.getElementById(
        "departureBoardFrameWidth"
    );
    const heightInput = document.getElementById(
        "departureBoardFrameHeight"
    );
    if (widthInput) {
        widthInput.value = String(display.width);
    }
    if (heightInput) {
        heightInput.value = String(display.height);
    }
    resizeDepartureBoardCanvasForActiveDisplay();
    renderDepartureBoardDisplayControls();
    renderDepartureBoardItems();
    renderDepartureBoardLayoutGrid();
    renderDepartureBoard();
    render();
    updateDepartureBoardTimeInputs();
    scheduleDepartureBoardAutoLanguage();
}

function addDepartureBoardDisplay() {
    stopDepartureBoardDisplayPlayback(false);
    const source = getActiveDepartureBoardDisplay();
    const display = {
        id: departureBoardNextDisplayId++,
        name: "",
        duration: 5,
        blinkOnTime: 0.5,
        blinkOffTime: 0.5,
        blinkCycleStart: Date.now(),
        width: source.width,
        height: source.height,
        defaultLanguage: source.defaultLanguage,
        placedItems: [],
        languageCycleStart: Date.now()
    };
    departureBoardDisplays.push(display);
    activateDepartureBoardDisplay(display.id);
}

function duplicateActiveDepartureBoardDisplay() {
    stopDepartureBoardDisplayPlayback(false);
    const source = getActiveDepartureBoardDisplay();
    const copy = {
        id: departureBoardNextDisplayId++,
        name: "",
        duration: source.duration,
        width: source.width,
        height: source.height,
        defaultLanguage: source.defaultLanguage,
        placedItems: JSON.parse(
            JSON.stringify(source.placedItems)
        ),
        languageCycleStart: Date.now(),
        blinkOnTime: source.blinkOnTime,
        blinkOffTime: source.blinkOffTime,
        blinkCycleStart: Date.now()
    };
    departureBoardDisplays.push(copy);
    activateDepartureBoardDisplay(copy.id);
}

function deleteActiveDepartureBoardDisplay() {
    if (departureBoardDisplays.length <= 1) return;
    stopDepartureBoardDisplayPlayback(false);
    const index = departureBoardDisplays.findIndex(
        display => display.id === departureBoardActiveDisplayId
    );
    if (index < 0) return;
    departureBoardDisplays.splice(index, 1);
    const next = departureBoardDisplays[
        Math.min(index, departureBoardDisplays.length - 1)
    ];
    activateDepartureBoardDisplay(next.id);
}

function resizeDepartureBoardCanvasForActiveDisplay() {
    sizeLed.width = departureBoardFrameWidth * 96;
    sizeLed.height = departureBoardFrameHeight * 96;
    cacheCanvas.width = sizeLed.width;
    cacheCanvas.height = sizeLed.height;
    slideTransitionCanvas.width = sizeLed.width;
    slideTransitionCanvas.height = sizeLed.height;
}

function startDepartureBoardDisplayPlayback() {
    if (departureBoardDisplays.length < 2) {
        showDepartureBoardError(
            "自動切替には表示枠が2つ以上必要です。"
        );
        return;
    }
    departureBoardIsPlaying = true;
    renderDepartureBoardDisplayControls();
    scheduleNextDepartureBoardDisplay();
}

function stopDepartureBoardDisplayPlayback(updateUi = true) {
    if (departureBoardDisplayTimer !== null) {
        clearTimeout(departureBoardDisplayTimer);
        departureBoardDisplayTimer = null;
    }
    departureBoardIsPlaying = false;
    if (updateUi) {
        renderDepartureBoardDisplayControls();
    }
}

function scheduleNextDepartureBoardDisplay() {
    if (!departureBoardIsPlaying) return;
    if (departureBoardDisplayTimer !== null) {
        clearTimeout(departureBoardDisplayTimer);
    }
    const current = getActiveDepartureBoardDisplay();
    const durationMs = Math.max(
        500,
        Number(current.duration || 5) * 1000
    );
    departureBoardDisplayTimer = setTimeout(() => {
        const currentIndex = departureBoardDisplays.findIndex(
            display => display.id === departureBoardActiveDisplayId
        );
        const next = departureBoardDisplays[
            (currentIndex + 1) % departureBoardDisplays.length
        ];
        activateDepartureBoardDisplay(
            next.id,
            { fromPlayback: true }
        );
        scheduleNextDepartureBoardDisplay();
    }, durationMs);
}

function getDepartureBoardAutomaticLanguage(display) {
    const cycleStart =
        Number(display.languageCycleStart) || Date.now();
    const elapsed =
        ((Date.now() - cycleStart) % 18000 + 18000) % 18000;
    return elapsed < 12000 ? "ja" : "en";
}

function getDepartureBoardPlacedItemLanguage(
    placed,
    display = getActiveDepartureBoardDisplay()
) {
    const setting = placed.language ?? "default";
    const language = setting === "default"
        ? (display.defaultLanguage ?? "ja")
        : setting;
    return language === "auto"
        ? getDepartureBoardAutomaticLanguage(display)
        : language;
}

function scheduleDepartureBoardAutoLanguage() {
    if (departureBoardAutoLanguageTimer !== null) {
        clearTimeout(departureBoardAutoLanguageTimer);
        departureBoardAutoLanguageTimer = null;
    }
    const display = getActiveDepartureBoardDisplay();
    const needsAuto = display.placedItems.some(placed => {
        const itemLanguage = placed.language ?? "default";
        return itemLanguage === "auto" ||
            (
                itemLanguage === "default" &&
                display.defaultLanguage === "auto"
            );
    });
    if (!needsAuto) return;
    const elapsed =
        ((Date.now() - display.languageCycleStart) % 18000 + 18000) % 18000;
    const untilNextSwitch = elapsed < 12000
        ? 12000 - elapsed
        : 18000 - elapsed;
    departureBoardAutoLanguageTimer = setTimeout(() => {
        renderDepartureBoard();
        scheduleDepartureBoardAutoLanguage();
    }, Math.max(50, untilNextSwitch + 25));
}


function ensureDepartureBoardDisplayUI() {
    const addButton = document.getElementById(
        "departureBoardAddDisplayButton"
    );
    const duplicateButton = document.getElementById(
        "departureBoardDuplicateDisplayButton"
    );
    const playbackButton = document.getElementById(
        "departureBoardDisplayPlaybackButton"
    );
    const deleteButton = document.getElementById(
        "departureBoardDeleteDisplayButton"
    );
    const languageSelect = document.getElementById(
        "departureBoardDisplayLanguage"
    );
    const durationInput = document.getElementById(
        "departureBoardDisplayDuration"
    );
    const blinkOnTimeInput = document.getElementById(
        "departureBoardBlinkOnTime"
    );
    const blinkOffTimeInput = document.getElementById(
        "departureBoardBlinkOffTime"
    );
    if (!addButton || addButton.dataset.initialized === "true") {
        return;
    }
    addButton.dataset.initialized = "true";
    addButton.addEventListener("click", addDepartureBoardDisplay);
    duplicateButton.addEventListener(
        "click",
        duplicateActiveDepartureBoardDisplay
    );
    playbackButton.addEventListener("click", () => {
        if (departureBoardIsPlaying) {
            stopDepartureBoardDisplayPlayback();
        } else {
            startDepartureBoardDisplayPlayback();
        }
    });
    deleteButton.addEventListener(
        "click",
        deleteActiveDepartureBoardDisplay
    );
    languageSelect.addEventListener("change", () => {
        const display = getActiveDepartureBoardDisplay();

        display.defaultLanguage = languageSelect.value;
        display.languageCycleStart = Date.now();

        renderDepartureBoard();
        scheduleDepartureBoardAutoLanguage();
    });
    durationInput.addEventListener("change", () => {
        const display = getActiveDepartureBoardDisplay();
        const duration = Number(durationInput.value);
        if (
            !Number.isInteger(duration) ||
            duration < 1 ||
            duration > 120
        ) {
            durationInput.value = display.duration;
            return;
        }
        display.duration = duration;
        normalizeDepartureBoardBlinkSettings(display);
        renderDepartureBoardDisplayControls();
        renderDepartureBoard();
        if (departureBoardIsPlaying) {
            scheduleNextDepartureBoardDisplay();
        }
    });
    blinkOnTimeInput.addEventListener("change", () => {
        updateDepartureBoardBlinkTime("on");
    });
    blinkOffTimeInput.addEventListener("change", () => {
        updateDepartureBoardBlinkTime("off");
    });
}

function renderDepartureBoardDisplayControls() {
    const tabs = document.getElementById(
        "departureBoardDisplayTabs"
    );
    const languageSelect = document.getElementById(
        "departureBoardDisplayLanguage"
    );
    const durationInput = document.getElementById(
        "departureBoardDisplayDuration"
    );
    const blinkOnTimeInput = document.getElementById(
        "departureBoardBlinkOnTime"
    );
    const blinkOffTimeInput = document.getElementById(
        "departureBoardBlinkOffTime"
    );
    const deleteButton = document.getElementById(
        "departureBoardDeleteDisplayButton"
    );
    const playbackButton = document.getElementById(
        "departureBoardDisplayPlaybackButton"
    );
    if (!tabs) return;
    departureBoardDisplays.forEach((display, index) => {
        display.name = getDepartureBoardOrdinal(index);
    });
    const needsRebuild =
        tabs.children.length !== departureBoardDisplays.length ||
        Array.from(tabs.children).some((button, index) =>
            Number(button.dataset.displayId) !==
            departureBoardDisplays[index].id
        );
    if (needsRebuild) {
        tabs.innerHTML = "";
        departureBoardDisplays.forEach(display => {
            const button = document.createElement("button");
            button.type = "button";
            button.dataset.displayId = display.id;
            button.addEventListener("click", () => {
                activateDepartureBoardDisplay(display.id);
            });
            tabs.appendChild(button);
        });
    }
    updateDepartureBoardDisplayTabs();
    const activeDisplay = getActiveDepartureBoardDisplay();
    languageSelect.value = activeDisplay.defaultLanguage ?? "ja";
    durationInput.value = String(activeDisplay.duration ?? 5);
    normalizeDepartureBoardBlinkSettings(activeDisplay);
    blinkOnTimeInput.value =
        activeDisplay.blinkOnTime.toFixed(2);
    blinkOffTimeInput.value =
        activeDisplay.blinkOffTime.toFixed(2);
    blinkOnTimeInput.min = "0.01";
    blinkOffTimeInput.min = "0.01";
    blinkOnTimeInput.max = "10";
    blinkOffTimeInput.max = "10";
    deleteButton.disabled =
        departureBoardDisplays.length <= 1;
    playbackButton.textContent = departureBoardIsPlaying
        ? "■ 停止"
        : "▶ 表示切替開始";
    playbackButton.style.backgroundColor =
        departureBoardIsPlaying
            ? "#e74c3c"
            : "#2E9D70";
}

function updateDepartureBoardDisplayTabs() {
    const buttons = document.querySelectorAll(
        "#departureBoardDisplayTabs button"
    );
    buttons.forEach(button => {
        const displayId = Number(button.dataset.displayId);
        const display = departureBoardDisplays.find(
            item => item.id === displayId
        );
        if (!display) return;
        const isActive =
            display.id === departureBoardActiveDisplayId;
        button.classList.toggle("active", isActive);
        if (departureBoardIsPlaying) {
            button.textContent = isActive
                ? display.name + "を表示中"
                : display.name;
        } else {
            button.textContent = isActive
                ? display.name + "を設定中"
                : display.name + "の設定を開く";
        }
    });
}

function normalizeDepartureBoardBlinkSettings(display) {
    let onTime = Number(display.blinkOnTime);
    let offTime = Number(display.blinkOffTime);
    if (!Number.isFinite(onTime)) {
        onTime = 0.5;
    }
    if (!Number.isFinite(offTime)) {
        offTime = 0.5;
    }
    onTime = Math.round(onTime * 100) / 100;
    offTime = Math.round(offTime * 100) / 100;
    onTime = Math.max(0.01, Math.min(10, onTime));
    offTime = Math.max(0.01, Math.min(10, offTime));
    display.blinkOnTime = onTime;
    display.blinkOffTime = offTime;
}

function updateDepartureBoardBlinkTime(changed) {
    const display = getActiveDepartureBoardDisplay();
    const input = document.getElementById(
        changed === "on"
            ? "departureBoardBlinkOnTime"
            : "departureBoardBlinkOffTime"
    );
    const value = Number(input.value);
    const centiseconds = Math.round(value * 100);
    if (
        !Number.isFinite(value) ||
        Math.abs(value * 100 - centiseconds) > 0.001 ||
        centiseconds < 1 ||
        centiseconds > 1000
    ) {
        renderDepartureBoardDisplayControls();
        return;
    }
    if (changed === "on") {
        display.blinkOnTime = centiseconds / 100;
    } else {
        display.blinkOffTime = centiseconds / 100;
    }
    display.blinkCycleStart = Date.now();
    renderDepartureBoardDisplayControls();
    renderDepartureBoard();
}

function isDepartureBoardBlinkOn(
    display = getActiveDepartureBoardDisplay()
) {
    const onTimeMs =
        Number(display.blinkOnTime) * 1000;
    const offTimeMs =
        Number(display.blinkOffTime) * 1000;
    const intervalMs = onTimeMs + offTimeMs;
    if (
        !Number.isFinite(intervalMs) ||
        intervalMs <= 0
    ) {
        return true;
    }
    const cycleStart =
        Number(display.blinkCycleStart) || Date.now();
    const elapsed =
        ((Date.now() - cycleStart) % intervalMs + intervalMs) %
        intervalMs;
    return elapsed < onTimeMs;
}

function scheduleDepartureBoardBlink() {
    if (departureBoardBlinkTimer !== null) {
        clearTimeout(departureBoardBlinkTimer);
        departureBoardBlinkTimer = null;
    }
    const display = getActiveDepartureBoardDisplay();
    if (!display) return;
    const hasBlinkItem = display.placedItems.some(
        placed => placed.blink
    );
    if (!hasBlinkItem) return;
    const onTimeMs =
        Number(display.blinkOnTime) * 1000;
    const offTimeMs =
        Number(display.blinkOffTime) * 1000;
    const intervalMs = onTimeMs + offTimeMs;
    const cycleStart =
        Number(display.blinkCycleStart) || Date.now();
    const elapsed =
        ((Date.now() - cycleStart) % intervalMs + intervalMs) %
        intervalMs;
    const remaining = elapsed < onTimeMs
        ? onTimeMs - elapsed
        : intervalMs - elapsed;
    departureBoardBlinkTimer = setTimeout(() => {
        departureBoardBlinkTimer = null;
        renderDepartureBoard();
    }, Math.max(10, remaining + 5));
}