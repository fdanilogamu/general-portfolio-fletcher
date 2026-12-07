const stressLesson = document.querySelector('.stress-lesson');
const stressStatus = stressLesson.querySelector('.stress-status');
const stressContour = stressLesson.querySelector('.stress-contour');
const stressCurve = stressContour.querySelector('path');
const stressStates = [...stressLesson.querySelectorAll('[data-stress]')].map((button) => ({
    button,
    scene: document.getElementById(`stress-${button.dataset.stress}`)
}));
let currentStress = stressStates.find(({ button }) => button.getAttribute('aria-pressed') === 'true');

function positionStressCurve(animate) {
    const frame = stressContour.getBoundingClientRect();
    const word = currentStress.button.getBoundingClientRect();
    const center = word.left + word.width / 2 - frame.left;
    stressContour.toggleAttribute('data-animate', animate);

    // Both tails run past the SVG viewport, keeping a continuous line as the peak moves.
    stressCurve.setAttribute('d', `M ${-frame.width} 32 H -28 C -14 32 -14 7 0 7 S 14 32 28 32 H ${frame.width}`);
    stressCurve.style.transform = `translateX(${center}px)`;
}

positionStressCurve(false);
const stressLayoutObserver = new ResizeObserver(() => positionStressCurve(false));
stressLayoutObserver.observe(stressContour);
for (const { button } of stressStates) {
    stressLayoutObserver.observe(button);
}

for (const selected of stressStates) {
    selected.button.addEventListener('click', () => {
        if (selected === currentStress) return;
        currentStress = selected;

        for (const state of stressStates) {
            const active = state === selected;
            state.button.setAttribute('aria-pressed', String(active));
            state.scene.classList.toggle('stress-inactive', !active);
        }

        positionStressCurve(true);
        const caption = selected.scene.querySelector('figcaption');
        stressStatus.replaceChildren(...Array.from(caption.children, (line) => line.cloneNode(true)));
    });
}
