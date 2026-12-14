import { AVATAR_URL } from "./Constants.js";

/* Children of each type */
const CHILD_TYPE = {
    location: 'artist',
    artist: 'painting',
    // painting: no children
};

const TYPES = ['location', 'artist', 'painting'];

let selectedParentId = null;    // String
let selectedChildId = null;     // String
let selectedArtworks = null;    // Vec<String>

let drawingLine = null;     // bool
let startX = 0;             // f32
let startY = 0;             // f32
let isDrawing = false;      // bool

/* ---------- Dragging  ---------- */
let dragged = null;     // bool   the box being dragged
let offsetX = 0;        // f32    where inside the box it was grabbed
let offsetY = 0;        // f32

let graph;              // HTML?
let modifyRelation;     // Impl Fn(Vec<String>)


/// saves shared variables to moule level and initializes artist and artworks cards. Also draws already existing relations as links.
export const initGraph = async (graphDiv, addLocationButton, entities, entityParent, alreadySelectedArtworks, relationModificationFunction) => {
    const counters = {};
    graph = graphDiv
    modifyRelation = relationModificationFunction;
    selectedArtworks = await alreadySelectedArtworks;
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

    const textContainer = document.createElement('div');
    textContainer.className = 'text-container';

    const text = document.createElement('span');
    text.className = 'label';
    text.textContent = label;

    const epoch = document.createElement('span');
    epoch.className = 'epoch';
    epoch.textContent = entity.material ?? '';

    textContainer.append(text, epoch);

    const ring = dockingRing(type, entity.id);
    ring.setAttribute('name', `--${type}-ring-${counters[type]}`);

    box.append(icon, textContainer, ring);
    return box;
};


const getBoxByEntityId = (id) =>
    graph.querySelector(`.box[data-entity-id="${id}"]`);


const dockingRing = (type, entityId) => {
    const ring = document.createElement('div');
    switch (type) {
        case 'painting': {
            ring.className = 'docking-ring left';
            ring.onpointerdown = (e) => {
                e.stopPropagation();
                selectedChildId = entityId;
                selectedParentId = null;
                onDrawingStarted(e);
            };
            ring.onpointerup = (e) => {
                e.stopPropagation();
                selectedChildId = entityId;
                onDrawingReleased();
            };
            break;
        }
        case 'artist': {
            ring.className = 'docking-ring right';
            ring.onpointerdown = (e) => {
                e.stopPropagation();
                selectedParentId = entityId;
                selectedChildId = null;
                onDrawingStarted(e);
            };
            ring.onpointerup = (e) => {
                e.stopPropagation();
                selectedParentId = entityId;
                onDrawingReleased();
            };
            break;
        }
    }
    return ring;
};


const onDrawingStarted = (e) => {
    isDrawing = true;
    updateAvailableRings();
    graph.classList.add('drawing');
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


/// removes the drawing line and updates the relation if a valid selection has been made.
const onDrawingReleased = () => {
    if (drawingLine) {
        drawingLine.remove();
        drawingLine = null;
    }
    isDrawing = false;
    graph.classList.remove('drawing');
    if (selectedChildId !== null && selectedParentId !== null) {
        selectedArtworks.push(selectedChildId.toString());
        modifyRelation(selectedArtworks);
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
    graph.classList.remove('drawing'); // Stop pulsing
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


/// removes the clicked relation
const onLinkClicked = (artworkId)=>{
    selectedArtworks = selectedArtworks.filter(id => id !== artworkId.toString());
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


const updateAvailableRings = () => {
    const assignedIds = new Set(selectedArtworks);
    graph.querySelectorAll('.docking-ring.left').forEach(ring => {
        const entityId = ring.parentElement.dataset.entityId;
        ring.classList.toggle(
            'available',
            !assignedIds.has(entityId.toString())
        );
    });
};