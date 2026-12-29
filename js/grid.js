// the grid in the background, it gets a new matrix as you scroll

const GRID_SIZE = 74; // pixels between two lines

// 2x2 matrices, it slowly goes from the first one at the top of the page to the last one at the bottom.
// [1, 0, 0, 1] is a normal grid, bigger changes tilt it more
const MATRICES = [
    [1, 0, 0, 1],
    [1, 0.16, 0, 1],
    [0.98, -0.17, 0.17, 0.98],
    [1.06, 0.1, 0.1, 0.96],
    [1, 0, 0, 1],
];

const gridCanvas = document.getElementById("grid");
const gridContext = gridCanvas.getContext("2d");
let currentMatrix = MATRICES[0];

function resizeGrid() {
    gridCanvas.width = innerWidth * pixelRatio();
    gridCanvas.height = innerHeight * pixelRatio();
}

// the matrix that belongs to how far down the page you are
function getTargetMatrix() {
    const pageHeight = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const position = clamp(scrollY / pageHeight, 0, 0.9999) * (MATRICES.length - 1);

    // mix the two matrices that it's in between
    const index = Math.floor(position);
    const amount = position - index;
    const smooth = amount * amount * (3 - 2 * amount);

    return MATRICES[index].map((value, i) => value + (MATRICES[index + 1][i] - value) * smooth);
}

function drawGrid() {
    // follow the target slowly, so that it doesn't jump
    const target = getTargetMatrix();
    const follow = lessMotion ? 1 : 0.07;
    currentMatrix = currentMatrix.map((value, i) => value + (target[i] - value) * follow);

    const [a, b, c, d] = currentMatrix;
    const lines = Math.ceil(Math.hypot(innerWidth, innerHeight) / GRID_SIZE) + 3;

    // multiplies both ends of the line with the matrix, just like in linear algebra
    function line(x1, y1, x2, y2) {
        gridContext.moveTo((a * x1 + b * y1) * GRID_SIZE, -(c * x1 + d * y1) * GRID_SIZE);
        gridContext.lineTo((a * x2 + b * y2) * GRID_SIZE, -(c * x2 + d * y2) * GRID_SIZE);
    }

    // put (0, 0) in the middle of the screen
    const ratio = pixelRatio();
    gridContext.setTransform(ratio, 0, 0, ratio, innerWidth / 2 * ratio, innerHeight / 2 * ratio);
    gridContext.clearRect(-innerWidth / 2, -innerHeight / 2, innerWidth, innerHeight);
    gridContext.lineWidth = 1;

    // normal lines
    gridContext.strokeStyle = "rgba(216, 87, 79, 0.1)";
    gridContext.beginPath();
    for(let i = -lines; i <= lines; i++) {
        if(i !== 0) {
            line(i, -lines, i, lines);
            line(-lines, i, lines, i);
        }
    }
    gridContext.stroke();

    // x and y axis
    gridContext.strokeStyle = "rgba(233, 229, 218, 0.16)";
    gridContext.beginPath();
    line(-lines, 0, lines, 0);
    line(0, -lines, 0, lines);
    gridContext.stroke();
}

resizeGrid();
addEventListener("resize", resizeGrid);
