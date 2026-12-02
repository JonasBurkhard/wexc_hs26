export const initGraph = (graph, addLocationButton)=>{

    /* Children of each type */
    const CHILD_TYPE = {
        location: 'artist',
        artist: 'painting',
        // painting: no children
    };

    const TYPES = ['location', 'artist', 'painting'];
    const BOX_SIZE = 120;

    /* The options shown in the picker for each type */
    const OPTIONS = {
        location: ['Paris', 'Amsterdam', 'Florence', 'Madrid', 'New York'],
        artist: ['Claude Monet', 'Vincent van Gogh', 'Leonardo da Vinci', 'Frida Kahlo', 'Rembrandt'],
        painting: ['Water Lilies', 'The Starry Night', 'Mona Lisa', 'The Two Fridas', 'The Night Watch'],
    };

    const counters = {};
    for (const type of TYPES) {
        counters[type] = graph.querySelectorAll(`.box.${type}`).length;
    }

    /* ---------- Creating boxes and links ---------- */

    const getType = (box) => TYPES.find((type) => box.classList.contains(type));

    /* Adds a "+" button to a box if its type can have children */
    const addPlusButton = (box) => {
        const childType = CHILD_TYPE[getType(box)];
        if (!childType || box.querySelector('.add-connection')) return;

        const button = document.createElement('button');
        button.className = 'add-connection';
        button.textContent = '+';
        button.title = `Add ${childType}`;
        box.append(button);
    };

    /* Creates Div Element for a Box */
    const createBox = (type, label, left, top) => {
        counters[type]++;
        const box = document.createElement('div');
        box.className = `box ${type}`;
        box.setAttribute('name', `--${type}-box-${counters[type]}`);
        box.style.left = left + 'px';
        box.style.top = top + 'px';

        const text = document.createElement('span');
        text.className = 'label';
        text.textContent = label;
        box.append(text);

        addPlusButton(box);
        return box;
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

    /* Picker dialog */
    const picker = document.querySelector('#picker');
    const pickerTitle = document.querySelector('#picker-title');
    const pickerOptions = document.querySelector('#picker-options');

    const choose = (type) => new Promise((resolve) => {
        pickerTitle.textContent = `Choose a ${type}`;
        pickerOptions.replaceChildren(...OPTIONS[type].map((option) => {
            const item = document.createElement('li');
            const button = document.createElement('button');
            button.value = option;
            button.textContent = option;
            item.append(button);
            return item;
        }));

        picker.returnValue = '';
        picker.addEventListener('close', () => {
            const value = picker.returnValue;
            resolve(value && value !== 'cancel' ? value : null);
        }, { once: true });
        picker.showModal();
    });

    const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

    /* Creates a child box near its parent and connects them */
    const addConnectedBox = async (parentBox) => {
        const childType = CHILD_TYPE[getType(parentBox)];
        if (!childType) return;

        const label = await choose(childType);
        if (!label) return;           // cancelled

        const rect = parentBox.getBoundingClientRect();
        const left = clamp(rect.left + Math.random() * 400 - 200, 0, innerWidth - BOX_SIZE);
        const top = clamp(rect.top + 150 + Math.random() * 100, 0, innerHeight - BOX_SIZE);

        const child = createBox(childType, label, left, top);
        // Order matters: an anchor must come before the element anchored to it
        graph.append(child, createLink(parentBox, child));
    };

    graph.querySelectorAll('.box').forEach(addPlusButton);

    /* Button to add unconnected location */
    addLocationButton.addEventListener('click', async () => {
        const label = await choose('location');
        if (!label) return;           // cancelled

        const left = Math.random() * (innerWidth - BOX_SIZE);
        const top = Math.random() * (innerHeight - BOX_SIZE);
        graph.append(createBox('location', label, left, top));
    });

    /* Add Button Listener */
    graph.addEventListener('click', (e) => {
        const button = e.target.closest('.add-connection');
        if (!button) return;
        addConnectedBox(button.closest('.box'));
    });

    /* ---------- Dragging  ---------- */
    let dragged = null;   // the box being dragged
    let offsetX = 0;      // where inside the box it was grabbed
    let offsetY = 0;

    document.addEventListener('pointerdown', (e) => {
        if (e.target.closest('.add-connection')) return;  // clicking "+" is not a drag
        const box = e.target.closest('.box');
        if (!box) return;

        e.preventDefault();
        dragged = box;
        const rect = box.getBoundingClientRect();
        offsetX = e.clientX - rect.left;
        offsetY = e.clientY - rect.top;
    });

    document.addEventListener('pointermove', (e) => {
        if (!dragged) return;
        dragged.style.left = (e.clientX - offsetX) + 'px';
        dragged.style.top = (e.clientY - offsetY) + 'px';
    });

    document.addEventListener('pointerup', () => {
        dragged = null;
    });
}