// draws everything that moves, once per frame

let lastFrame = performance.now();

function frame(now) {
    // seconds since the last frame, but never too many, or things would jump after switching tabs
    const delta = clamp((now - lastFrame) / 1000, 0, 0.05);
    lastFrame = now;

    drawGrid();
    drawIsland(delta);

    requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
