import {AVATAR_URL}             from "./Constants.js";

/* Children of each type */
const CHILD_TYPE = {
    location: 'artist',
    artist: 'painting',
    // painting: no children
};

const TYPES = ['location', 'artist', 'painting'];

let selectedParent = null;
let selectedChild = null;

let drawingLine = null;
let startX = 0;
let startY = 0;
let isDrawing = false;

/* ---------- Dragging  ---------- */
let dragged = null;   // the box being dragged
let offsetX = 0;      // where inside the box it was grabbed
let offsetY = 0;

let graph;
let modifyRelation;

export const initGraph = (graph_div, addLocationButton, entities, entityParent, relationModificationFunction)=>{
    const counters = {};
    graph = graph_div
    modifyRelation = relationModificationFunction;
    entities.forEach((e, index)=>{
        const box = createBox(
            TYPES[2],
            e.displayedAs,
            400,
            10 + index*60,
            counters,
            e,
            relationModificationFunction
        );
        graph.append(box);
    });
    const parentBox = createBox(
        TYPES[1],
        entityParent.displayedAs,
        200,
        50,
        counters,
        entityParent,
        relationModificationFunction
    );
    graph.append(parentBox);
    for (const type of TYPES) {
         counters[type] = graph.querySelectorAll(`.box.${type}`).length;
    };
}

/* Creates Div Element for a Box */
const createBox = (type, label, left, top,counters, entity, relationModificationFunction) => {
    counters[type]++;
    const box = document.createElement('div');
    box.className = `box ${type} g4-option`;
    box.setAttribute('name', `--${type}-box-${counters[type]}`);
    box.style.left = left + 'px';
    box.style.top = top + 'px';
    const text = document.createElement('span');
    text.className = 'label';
    text.textContent = label;
    box.append(text);

    const icon = document.createElement('span');
    icon.className = 'icon';
    const img = document.createElement('img');
    img.height = 100;
    img.width = 100;
    img.src = entity.pictureUrl ?? AVATAR_URL;
    icon.append(img);
    box.append(icon);

    box.append(dockingRing(type, entity.id, relationModificationFunction))
    return box;
};

const dockingRing = (type, entityId, relationModificationFunction) => {
    const ring = document.createElement('div');
    switch (type) {
        case 'painting': {
            ring.className = 'docking-ring left';
            ring.onpointerdown = (e) => {
                e.stopPropagation();
                selectedChild = entityId;
                selectedParent = null;
                onDrawingStarted(e);
            };
            break;
        }
        case 'artist': {
            ring.className = 'docking-ring right';
            ring.onpointerdown = (e) => {
                e.stopPropagation();
                selectedParent = entityId;
                selectedChild = null;
                onDrawingStarted(e);
            };
            break;
        }
    }
    return ring;
};

const onDrawingStarted = (e) => {
    isDrawing = true;
    const rect = graph.getBoundingClientRect();
    startX = e.clientX - rect.left;
    startY = e.clientY - rect.top;
    drawingLine = document.createElement('div');
    drawingLine.className = 'temp-line';
    graph.append(drawingLine);
    updateTempLine(e);
};

const updateTempLine = (e) => {
    if (!drawingLine) return;
    const rect = graph.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const dx = mouseX - startX;
    const dy = mouseY - startY;
    const length = Math.sqrt(dx * dx + dy * dy);
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    drawingLine.style.width = `${length}px`;
    drawingLine.style.left = `${startX}px`;
    drawingLine.style.top = `${startY}px`;
    drawingLine.style.transform = `rotate(${angle}deg)`;
};

const onDrawingReleased = (relationModificationFunction) => {
    if (drawingLine) {
        drawingLine.remove();
        drawingLine = null;
    }
    isDrawing = false;
    console.log("selected child:", selectedChild);
    console.log("selected parent:", selectedParent);
    if (selectedChild !== null && selectedParent !== null) {
        relationModificationFunction([selectedChild]);
    }
    selectedChild = null;
    selectedParent = null;
};

const cancelDrawing = () => {
    drawingLine?.remove();
    drawingLine = null;

    isDrawing = false;
    selectedChild = null;
    selectedParent = null;
};

/* Builds Div Element for a Link */
const createLink = (fromBox, toBox) => {
    const link = document.createElement('div');
    link.className = 'link';
    link.setAttribute('x', fromBox.getAttribute('name'));
    link.setAttribute('y', toBox.getAttribute('name'));
    link.innerHTML = '<a></a><b></b><c></c><d></d>';
    return link;
};

// Start either drawing or dragging
document.addEventListener('pointerdown', (e) => {
    // Ignore clicks on docking rings (they handle themselves)
    if (e.target.closest('.docking-ring')) return;
    if (e.target.closest('.add-connection')) return;
    const box = e.target.closest('.box');
    if (!box) return;
    e.preventDefault();
    // Start dragging
    dragged = box;
    const rect = box.getBoundingClientRect();
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;
});


// Move either the temporary line or the dragged box
document.addEventListener('pointermove', (e) => {
    if (isDrawing) {
        updateTempLine(e);
        return;
    }
    if (dragged) {
        const rect = graph.getBoundingClientRect();
        dragged.style.left = (e.clientX - rect.left - offsetX) + 'px';
        dragged.style.top = (e.clientY - rect.top - offsetY) + 'px';
    }
});


// Finish drawing or dragging
document.addEventListener('pointerup', (e) => {
    if (isDrawing) {
        const releasedOnRing = e.target.closest('.docking-ring');
        if (releasedOnRing) {
            const isValidConnection =
                (selectedParent !== null && releasedOnRing.classList.contains('left')) ||
                (selectedChild !== null && releasedOnRing.classList.contains('right'));
            if (isValidConnection) {
                onDrawingReleased(modifyRelation);
            } else {
                cancelDrawing();
            }
        } else {
            cancelDrawing();
        }
    }
    dragged = null;
});