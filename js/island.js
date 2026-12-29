// the little island: a tiny version of mc_clone, with the same textures

const ISLAND_SIZE = 8;     // how far it goes out from the middle, in blocks
const ISLAND_TREES = 3;    // how many trees it tries to plant
const TURN_SPEED = 0.16;   // how fast it turns by itself

// where each block is in the texture atlas: [side, top, bottom], counted in tiles of 16 pixels
const BLOCKS = {
    1:  [[0, 0], [2, 0], [1, 0]], // grass
    2:  [[1, 0], [1, 0], [1, 0]], // dirt
    3:  [[3, 0], [5, 0], [4, 0]], // stone
    4:  [[6, 0], [6, 0], [6, 0]], // sand
    5:  [[2, 1], [3, 1], [3, 1]], // log
    6:  [[4, 1], [4, 1], [4, 1]], // leaves
    7:  [[5, 1], [5, 1], [5, 1]], // planks
    8:  [[6, 1], [6, 1], [6, 1]], // bricks
    9:  [[7, 1], [7, 1], [7, 1]], // diamond
    10: [[8, 1], [9, 1], [9, 1]], // smiley
    11: [[7, 0], [7, 0], [7, 0]], // water
};
const ATLAS_TILES = 16; // tiles in each row of the atlas

// the 6 sides of a block: the direction it faces, its 4 corners, how bright it is, and which texture it uses
const SIDES = [
    { direction: [1, 0, 0],  corners: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], light: 0.74, texture: 0 },
    { direction: [-1, 0, 0], corners: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], light: 0.6,  texture: 0 },
    { direction: [0, 1, 0],  corners: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], light: 1,    texture: 1 },
    { direction: [0, -1, 0], corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], light: 0.4,  texture: 2 },
    { direction: [0, 0, 1],  corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], light: 0.85, texture: 0 },
    { direction: [0, 0, -1], corners: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], light: 0.52, texture: 0 },
];


// ---------- the blocks ----------

// every block is saved under its position, like "3,-1,2". anything that isn't in here is air
const blocks = new Map();

function getBlock(x, y, z) {
    return blocks.get(x + "," + y + "," + z) || 0;
}

function setBlock(x, y, z, type) {
    if(type === 0) {
        blocks.delete(x + "," + y + "," + z);
    }
    else {
        blocks.set(x + "," + y + "," + z, type);
    }
}


// ---------- making the island ----------

const noiseSeed = Math.random() * 999;

// a random number between 0 and 1 that's always the same for the same position
function randomAt(x, y) {
    const value = Math.sin(x * 127.1 + y * 311.7 + noiseSeed) * 43758.5;
    return value - Math.floor(value);
}

// smooth noise, mixes the random numbers of the 4 closest whole positions
function noise(x, y) {
    const left = Math.floor(x);
    const top = Math.floor(y);
    const smoothX = (x - left) ** 2 * (3 - 2 * (x - left));
    const smoothY = (y - top) ** 2 * (3 - 2 * (y - top));

    const upper = randomAt(left, top) * (1 - smoothX) + randomAt(left + 1, top) * smoothX;
    const lower = randomAt(left, top + 1) * (1 - smoothX) + randomAt(left + 1, top + 1) * smoothX;

    return upper * (1 - smoothY) + lower * smoothY;
}

// height of the ground at each position
function groundHeight(x, z) {
    return Math.round(noise(x * 0.2 + 9, z * 0.2 + 4) * 6 - 1);
}

function pickBlock(x, y, z, height) {
    if(y > height) {
        return 11; // water
    }
    if(height <= 0 && y >= height - 1) {
        return 4; // sand
    }
    if(y === height) {
        return 1; // grass
    }
    if(y > height - 3) {
        return 2; // dirt
    }
    // stone, with a small chance of diamonds
    return randomAt(x * 3 + y, z * 7 + y) > 0.965 ? 9 : 3;
}

function createLand() {
    for(let x = -ISLAND_SIZE; x <= ISLAND_SIZE; x++) {
        for(let z = -ISLAND_SIZE; z <= ISLAND_SIZE; z++) {
            // distance from the middle, the noise makes the edge uneven
            const distance = Math.hypot(x, z) + noise(x * 0.4 + 50, z * 0.4) * 3 - 1.5;
            if(distance > ISLAND_SIZE - 1) {
                continue;
            }

            // it goes deeper in the middle than at the edge
            const height = groundHeight(x, z);
            const depth = Math.round((ISLAND_SIZE - distance) * 0.75 + noise(x * 0.6, z * 0.6 + 30) * 2);

            for(let y = -depth; y <= Math.max(height, 0); y++) {
                setBlock(x, y, z, pickBlock(x, y, z, height));
            }
        }
    }
}

// a tree needs grass under it, and nothing else around it
function canPlantTree(x, ground, z) {
    if(ground <= 0 || getBlock(x, ground, z) !== 1) {
        return false;
    }
    for(let a = -2; a <= 2; a++) {
        for(let b = -2; b <= 2; b++) {
            if(getBlock(x + a, ground + 1, z + b) !== 0) {
                return false;
            }
        }
    }
    return true;
}

function plantTree(x, ground, z) {
    const top = ground + 3;

    // two layers of leaves with some of the corners missing, and one on top
    for(let a = -1; a <= 1; a++) {
        for(let b = -1; b <= 1; b++) {
            for(let layer = 0; layer < 2; layer++) {
                const isCorner = a !== 0 && b !== 0;
                if(!isCorner || Math.random() > 0.35 * (layer + 1)) {
                    setBlock(x + a, top + layer, z + b, 6);
                }
            }
        }
    }
    setBlock(x, top + 2, z, 6);

    for(let y = ground + 1; y <= top; y++) {
        setBlock(x, y, z, 5);
    }
}

function createTrees() {
    let planted = 0;

    // keep trying random spots, but give up at some point
    for(let i = 0; i < 200 && planted < ISLAND_TREES; i++) {
        const x = Math.round((Math.random() * 2 - 1) * (ISLAND_SIZE - 3));
        const z = Math.round((Math.random() * 2 - 1) * (ISLAND_SIZE - 3));
        const ground = groundHeight(x, z);

        if(canPlantTree(x, ground, z)) {
            plantTree(x, ground, z);
            planted++;
        }
    }
}


// ---------- drawing it ----------

const islandCanvas = document.getElementById("island");
const digButton = document.getElementById("dig");
const buildButton = document.getElementById("build");

let renderer, scene, camera, island, mesh;
let islandVisible = true;

let rotation = 0.7;
let tilt = 0.45;
let turning = TURN_SPEED;

// same trick as in mc_clone: only build the sides that touch air
function updateMesh() {
    const positions = [];
    const textureCoords = [];
    const colors = [];
    const indices = [];

    for(const [position, type] of blocks) {
        const [x, y, z] = position.split(",").map(Number);

        for(const side of SIDES) {
            // something is in front of this side, so nobody can see it
            if(getBlock(x + side.direction[0], y + side.direction[1], z + side.direction[2]) !== 0) {
                continue;
            }

            const tile = BLOCKS[type][side.texture];
            const first = positions.length / 3;

            side.corners.forEach((corner, i) => {
                positions.push(x + corner[0] - 0.5, y + corner[1] - 1, z + corner[2] - 0.5);
                colors.push(side.light, side.light, side.light);

                // 0.02 and 0.98 instead of 0 and 1, so that the tiles next to it don't bleed in
                const right = i === 1 || i === 2 ? 0.98 : 0.02;
                const down = i < 2 ? 0.98 : 0.02;
                textureCoords.push((tile[0] + right) / ATLAS_TILES, 1 - (tile[1] + down) / ATLAS_TILES);
            });

            // two triangles
            indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
        }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(textureCoords, 2));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);

    // throw away the old mesh and use the new one
    mesh.geometry.dispose();
    mesh.geometry = geometry;
}

function resizeIsland() {
    const width = islandCanvas.clientWidth;
    const height = islandCanvas.clientHeight;

    renderer.setPixelRatio(pixelRatio());
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
}

function setupIsland() {
    renderer = new THREE.WebGLRenderer({ canvas: islandCanvas, alpha: true, antialias: true });
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(30, 1, 1, 200);
    camera.position.set(0, 1, 54);

    island = new THREE.Group();
    scene.add(island);

    // nearest filter keeps the pixels sharp
    const atlas = new THREE.TextureLoader().load("media/atlas.png");
    atlas.magFilter = THREE.NearestFilter;
    atlas.minFilter = THREE.NearestFilter;
    atlas.generateMipmaps = false;

    mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map: atlas, vertexColors: true }));
    island.add(mesh);

    createLand();
    createTrees();
    updateMesh();

    resizeIsland();
    addEventListener("resize", resizeIsland);
    whenVisible(islandCanvas, (visible) => islandVisible = visible);

    islandCanvas.onpointerdown = pointerDown;
    islandCanvas.onpointermove = pointerMove;
    islandCanvas.onpointerup = pointerUp;
    islandCanvas.onpointercancel = () => pointer = null;
}

function drawIsland(delta) {
    if(!renderer || !islandVisible) {
        return;
    }

    // it keeps turning when you click, only dragging takes over.
    // after a drag it slowly goes back to its normal speed
    if(!pointer || !pointer.dragging) {
        const normalSpeed = lessMotion ? 0 : TURN_SPEED;
        turning += (normalSpeed - turning) * (1 - Math.exp(-delta * 3));
        rotation += turning * delta;
    }

    island.rotation.set(tilt, rotation, 0);
    renderer.render(scene, camera);
}


// ---------- digging, building and dragging ----------

let building = false;
let pointer = null; // only set while the mouse button is held down

function setBuilding(value) {
    building = value;
    digButton.setAttribute("aria-pressed", !value);
    buildButton.setAttribute("aria-pressed", value);
}
digButton.onclick = () => setBuilding(false);
buildButton.onclick = () => setBuilding(true);

// shoot a ray from the camera through the mouse, and see where it hits the island
function findHit(event) {
    const box = islandCanvas.getBoundingClientRect();
    const mouse = new THREE.Vector2(
        (event.clientX - box.left) / box.width * 2 - 1,
        1 - (event.clientY - box.top) / box.height * 2,
    );

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);
    const hit = raycaster.intersectObject(mesh)[0];

    if(!hit) {
        return null;
    }
    return { point: island.worldToLocal(hit.point.clone()), normal: hit.face.normal.clone() };
}

function changeBlock(hit) {
    // the point is exactly on the side of a block, so go half a block in to dig, or half a block out to build
    const step = building ? 0.5 : -0.5;
    const x = Math.floor(hit.point.x + hit.normal.x * step + 0.5);
    const y = Math.floor(hit.point.y + hit.normal.y * step + 1);
    const z = Math.floor(hit.point.z + hit.normal.z * step + 0.5);

    // random block from 1 to 10 (everything except water)
    const type = building ? 1 + Math.floor(Math.random() * 10) : 0;

    setBlock(x, y, z, type);
    updateMesh();
}

function pointerDown(event) {
    pointer = {
        startX: event.clientX,
        startY: event.clientY,
        x: event.clientX,
        y: event.clientY,
        dragging: false,
        speed: 0,
        hit: findHit(event), // remember it now, because the island keeps turning
    };
    islandCanvas.setPointerCapture(event.pointerId);
}

function pointerMove(event) {
    if(!pointer) {
        return;
    }

    // it only counts as dragging after a few pixels, nobody holds the mouse perfectly still
    const moved = Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY);
    if(!pointer.dragging && moved > 6) {
        pointer.dragging = true;
        pointer.x = event.clientX;
        pointer.y = event.clientY;
    }

    if(pointer.dragging) {
        pointer.speed = (event.clientX - pointer.x) * 0.013;
        rotation += pointer.speed;
        tilt = clamp(tilt + (event.clientY - pointer.y) * 0.009, -0.2, 1.2);

        pointer.x = event.clientX;
        pointer.y = event.clientY;
    }
}

function pointerUp() {
    if(!pointer) {
        return;
    }

    if(pointer.dragging) {
        turning = clamp(pointer.speed * 40, -4, 4); // keep some of the spin
    }
    else if(pointer.hit) {
        changeBlock(pointer.hit);
    }
    pointer = null;
}


// if the browser can't do 3d, the rest of the page should still work
try {
    setupIsland();
}
catch(error) {
    renderer = null;
    console.warn("couldn't create the island:", error);
}
