import { AVATAR_URL } from "./Constants.js";

/* Children of each type */
const CHILD_TYPE = {
    location: 'artist',
    artist: 'painting',
    // painting: no children
};

const TYPES = ['location', 'artist', 'painting'];

let selectedParentId = null;
let selectedChildId = null;
let selectedArtworks = null;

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

export const initGraph = async (graph_div, addLocationButton, entities, entityParent, already_selected_artworks, relationModificationFunction) => {
    const counters = {};
    graph = graph_div
    modifyRelation = relationModificationFunction;
    // Vec<String>>
    selectedArtworks = await already_selected_artworks;
    selectedArtworks.map(x => x.toString())
    const parentBox = createBox(
        TYPES[1],
        entityParent.displayedAs,
        50,
        200,
        counters,
        entityParent,
        relationModificationFunction
    );
    graph.append(parentBox);
    entities.forEach((e, index) => {
        const box = createBox(
            TYPES[2],
            e.displayedAs,
            400,
            10 + index * 100,
            counters,
            e,
            relationModificationFunction
        );
        graph.append(box);
        if (selectedArtworks.includes(e.id.toString()) ){ 
            const link = createLink(parentBox, box);
            graph.append(link);
        };
        
    });

    for (const type of TYPES) {
        counters[type] = graph.querySelectorAll(`.box.${type}`).length;
    };
}

/* Creates Div Element for a Box */
const createBox = (type, label, left, top, counters, entity, relationModificationFunction) => {
    counters[type] = (counters[type] ?? 0) + 1;

    const box = document.createElement('div');
    box.className = `box ${type} g4-option`;
    box.setAttribute('name', `--${type}-box-${counters[type]}`);
    box.style.left = left + 'px';
    box.style.top = top + 'px';
    box.dataset.entityId = entity.id;

    const icon = document.createElement('span');
    icon.className = 'icon';

    const img = document.createElement('img');
    img.src = entity.pictureUrl ?? AVATAR_URL;
    icon.append(img);

    const text = document.createElement('span');
    text.className = 'label';
    text.textContent = label;

    box.append(icon, text);
    
    const ring = dockingRing(type, entity.id, relationModificationFunction);
    ring.setAttribute('name', `--${type}-ring-${counters[type]}`);
    box.append(ring);

    return box;
};

const getBoxByEntityId = (id) =>
    graph.querySelector(`.box[data-entity-id="${id}"]`);

const dockingRing = (type, entityId,  relationModificationFunction) => {
    const ring = document.createElement('div');
    switch (type) {
        case 'painting': {
            ring.className = 'docking-ring left';
            ring.onpointerdown = (e) => {
                e.stopPropagation();
                console.log("PAINTING RING CLICKED");
                console.log("Painting ID:", entityId);
                selectedChildId = entityId;
                selectedParentId = null;
                onDrawingStarted(e);
            };
            ring.onpointerup = (e) => {
                e.stopPropagation();
                selectedChildId = entityId;
                onDrawingReleased(relationModificationFunction);
            };
            break;
        }
        case 'artist': {
            ring.className = 'docking-ring right';
            ring.onpointerdown = (e) => {
                e.stopPropagation();
                console.log("ARTIST RING CLICKED");
                console.log("Artist ID:", entityId);
                selectedParentId = entityId;
                selectedChildId = null;
                onDrawingStarted(e);
            };
            ring.onpointerup = (e) => {
                e.stopPropagation();
                selectedParentId = entityId;
                onDrawingReleased(relationModificationFunction);
            };
            break;
        }
    }
    return ring;
};

const onDrawingStarted = (e) => {
    isDrawing = true;
    const pos = getGraphPosition(e);
    startX = pos.x;
    startY = pos.y;
    drawingLine = document.createElement('div');
    drawingLine.className = 'temp-line';
    graph.append(drawingLine);
    updateTempLine(e);
};

const updateTempLine = (e) => {
    if (!drawingLine) return;
    const pos = getGraphPosition(e);
    const dx = pos.x - startX;
    const dy = pos.y - startY;
    const length = Math.hypot(dx, dy);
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
    console.log("selected child:", selectedChildId);
    console.log("selected parent:", selectedParentId);
    if (selectedChildId !== null && selectedParentId !== null) {
        selectedArtworks.push(selectedChildId.toString())
        console.log(selectedArtworks)
        relationModificationFunction(selectedArtworks);
        const parentBox = getBoxByEntityId(selectedParentId);
        const childBox = getBoxByEntityId(selectedChildId);
        const link = createLink(parentBox, childBox);
        graph.append(link);
    }
    selectedChildId = null;
    selectedParentId = null;
};

const cancelDrawing = () => {
    drawingLine?.remove();
    drawingLine = null;
    isDrawing = false;
    selectedChildId = null;
    selectedParentId = null;
};

/* Builds Div Element for a Link */
const createLink = (fromBox, toBox) => {
    const link = document.createElement('div');
    link.className = 'link';
    link.setAttribute('x', fromBox.querySelector('.docking-ring').getAttribute('name'));
    link.setAttribute('y', toBox.querySelector('.docking-ring').getAttribute('name'));
    link.innerHTML = '<a></a><b></b><c></c><d></d>';
    link.addEventListener('click', (e) => {
        onLinkClicked(toBox.dataset.entityId);
        link.remove();
    })
    return link;
};

const onLinkClicked = (artworkId)=>{
    console.log(artworkId)
    selectedArtworks = selectedArtworks.filter(id => id !== artworkId.toString());
    console.log("artwork with id: " + artworkId + " removed.")
    console.log(selectedArtworks)
    modifyRelation(selectedArtworks)
}

// Start either drawing or dragging
document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.docking-ring')) return;
    if (e.target.closest('.add-connection')) return;
    const box = e.target.closest('.box');
    if (!box) return;
    e.preventDefault();
    dragged = box;
    const rect = box.getBoundingClientRect();
    // Preserve the exact point where the box was grabbed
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
        const pos = getGraphPosition(e);
        dragged.style.left = `${pos.x - offsetX}px`;
        dragged.style.top = `${pos.y - offsetY}px`;
    }
});


// Finish drawing or dragging
document.addEventListener('pointerup', (e) => {
    if (isDrawing) {
        const releasedOnRing = e.target.closest('.docking-ring');
        if (releasedOnRing) {
            const isValidConnection =
                (selectedParentId !== null && releasedOnRing.classList.contains('left')) ||
                (selectedChildId !== null && releasedOnRing.classList.contains('right'));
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

const getGraphPosition = (e) => {
    const rect = graph.getBoundingClientRect();

    return {
        x: e.clientX - rect.left - graph.clientLeft + graph.scrollLeft,
        y: e.clientY - rect.top - graph.clientTop + graph.scrollTop
    };
};