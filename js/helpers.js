// small things that the other files use

// true if someone turned off animations on their computer, then everything just stands still
const lessMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// how many real pixels there are for each css pixel (2 on retina screens), more than 2 is just a waste
function pixelRatio() {
    return Math.min(2, devicePixelRatio || 1);
}

// keep a number between two others
function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

// calls the function with true when the element comes on screen, and false when it leaves,
// so that nothing gets drawn while nobody can see it
function whenVisible(element, callback, margin = "0px") {
    const observer = new IntersectionObserver((entries) => {
        callback(entries[entries.length - 1].isIntersecting);
    }, { rootMargin: margin });

    observer.observe(element);
}

// only play the clips that are on screen
for(const video of document.querySelectorAll("video")) {
    if(lessMotion) {
        video.controls = true;
        continue;
    }

    whenVisible(video, (visible) => {
        if(visible) {
            video.play().catch(() => {}); // some browsers block it, then it just shows the picture
        }
        else {
            video.pause();
        }
    }, "100px");
}
