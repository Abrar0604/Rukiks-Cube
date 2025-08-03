/// <reference path="libs/vector/vector.ts" />
/// <reference path="libs/utils/rng.ts" />
/// <reference path="libs/utils/store.ts" />
/// <reference path="libs/utils/table.ts" />
/// <reference path="libs/utils/utils.ts" />
/// <reference path="libs/utils/stopwatch.ts" />
/// <reference path="libs/utils/ability.ts" />
/// <reference path="libs/utils/anim.ts" />
/// <reference path="libs/rect/rect.ts" />
/// <reference path="libs/event/eventqueue.ts" />
/// <reference path="libs/event/eventsystem.ts" />
/// <reference path="libs/utils/camera.ts" />
/// <reference path="libs/networking/entity.ts" />
/// <reference path="libs/networking/server.ts" />
/// <reference path="cube.ts" />
/// <reference path="pathfind.ts" />
declare var Quaternion;

// This script will run after the HTML is fully loaded because of the 'defer' attribute in the script tag.

// --- Get Canvas and Context from the HTML ---
const canvas = document.getElementById('cubeCanvas') as HTMLCanvasElement;
if (!canvas) {
    throw new Error("Fatal Error: Canvas element with id 'cubeCanvas' not found in HTML!");
}
const ctxt = canvas.getContext('2d');
if (!ctxt) {
    throw new Error("Fatal Error: Could not get 2D rendering context from canvas.");
}
const screensize = new Vector(canvas.width, canvas.height);


// --- Main Application Logic ---
var gridsize = 50;
var cube = new Cube();

// --- Find all UI elements ---
var rotbtncontainer = document.querySelector('#rotbtncontainer');
var invrotbtncontainer = document.querySelector('#invrotbtncontainer');
var doublerotbtncontainer = document.querySelector('#doublerotbtncontainer');
var specialbuttoncontainer = document.querySelector('#specialbtncontainer');

var rngseedelement = document.querySelector('#seedvalue') as HTMLInputElement;
var erroroutput = document.querySelector('#erroroutput') as HTMLElement;
var perspectiveSelect = document.querySelector('#perspectiveSelect') as HTMLSelectElement;
var outputinput = document.querySelector('#outputinput') as HTMLTextAreaElement;

// --- Initialize cube and settings ---
cube.RNG.seed = rngseedelement.valueAsNumber;
rngseedelement.addEventListener('change', e => {
    cube.RNG.seed = rngseedelement.valueAsNumber;
});

// --- Create Rotation Buttons ---
for (let action of 'F B R L U D'.split(/\s+/)) {
    rotbtncontainer.insertAdjacentHTML('beforeend', `<button>${action}</button>`);
    rotbtncontainer.lastElementChild.addEventListener('click', () => {
        cube.apply(action, true, perspectiveSelect.value);
    });
}
for (let action of 'Fi Bi Ri Li Ui Di'.split(/\s+/)) {
    invrotbtncontainer.insertAdjacentHTML('beforeend', `<button>${action}</button>`);
    invrotbtncontainer.lastElementChild.addEventListener('click', () => {
        cube.apply(action, true, perspectiveSelect.value);
    });
}
for (let action of 'F2 B2 R2 L2 U2 D2'.split(/\s+/)) {
    doublerotbtncontainer.insertAdjacentHTML('beforeend', `<button>${action}</button>`);
    doublerotbtncontainer.lastElementChild.addEventListener('click', () => {
        cube.apply(action, true, perspectiveSelect.value);
    });
}

// --- Create Special Action Buttons ---
function createButton(name: string, callback: (e: MouseEvent) => void) {
    specialbuttoncontainer.insertAdjacentHTML('beforeend', `<button>${name}</button>`);
    specialbuttoncontainer.lastElementChild.addEventListener('click', callback);
}

createButton('Reset', e => cube.reset());
createButton('Scramble', e => outputinput.value = cube.scramble());
createButton('Solve', e => {
    try {
        outputinput.value = cube.gensolve();
        erroroutput.innerText = '';
    } catch (errors) {
        erroroutput.innerText = Array.isArray(errors) ? errors.join('\n') : String(errors);
    }
});
createButton('Apply', (e: MouseEvent) => {
    cube.apply(outputinput.value, true, perspectiveSelect.value);
    if (!e.ctrlKey) {
        outputinput.value = '';
    }
});
createButton('Apply1', e => {
    cube.apply(take1fromoutputinput(), true, perspectiveSelect.value);
});
createButton('Undo', e => {
    var out = cube.undo();
    if (out) {
        outputinput.value = out + ' ' + outputinput.value;
    }
});
createButton('Scramble & Solve', e => {
    cube.apply(cube.scramble());
    try {
        var out = cube.gensolve();
        cube.apply(out);
        outputinput.value = out;
        erroroutput.innerText = '';
    } catch (errors) {
        erroroutput.innerText = Array.isArray(errors) ? errors.join('\n') : String(errors);
    }
});
createButton('export', e => {
    outputinput.value = cube.export();
});
createButton('import', e => { cube.import(outputinput.value) });

// --- Keyboard Shortcuts ---
document.addEventListener('keydown', e => {
    var keymap = {
        'KeyU': 'U', 'KeyF': 'F', 'KeyD': 'D',
        'KeyL': 'L', 'KeyB': 'B', 'KeyR': 'R',
    };
    if (keymap[e.code] && document.activeElement !== outputinput) {
        cube.apply(keymap[e.code], true, perspectiveSelect.value);
    }
});

// --- Helper function for "Apply1" ---
function take1fromoutputinput() {
    var index = outputinput.value.search(/\s+/);
    var out = index === -1 ? outputinput.value : outputinput.value.substr(0, index);
    outputinput.value = index === -1 ? '' : outputinput.value.substr(index).trim();
    return out;
}

// --- Drawing Functions ---
function drawCube(cube: Cube, ctxt: CanvasRenderingContext2D) {
    for (var face of cube.cubeletFaces) {
        var pos2d = cube.convert3dto2d(face.parent.pos, face.normal);
        var abs = pos2d.c().scale(gridsize);
        ctxt.fillStyle = face.color;
        ctxt.fillRect(abs.x, abs.y, gridsize, gridsize);
        ctxt.strokeStyle = 'black';
        ctxt.lineWidth = 2;
        ctxt.strokeRect(abs.x, abs.y, gridsize, gridsize);
    }
}

// --- Start Animation Loop ---
// This uses the loop function from your library.
loop((dt) => {
    ctxt.fillStyle = '#EEEEEE'; // A light grey background
    ctxt.fillRect(0, 0, screensize.x, screensize.y);
    drawCube(cube, ctxt);
});