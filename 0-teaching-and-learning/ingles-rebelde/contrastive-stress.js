const stressLesson = document.querySelector('.stress-lesson');
const stressStatus = stressLesson.querySelector('.stress-status');
const stressStates = [...stressLesson.querySelectorAll('[data-stress]')].map((button) => ({
    button,
    scene: document.getElementById(`stress-${button.dataset.stress}`)
}));

for (const selected of stressStates) {
    selected.button.addEventListener('click', () => {
        if (selected.button.getAttribute('aria-pressed') === 'true') return;

        for (const state of stressStates) {
            const active = state === selected;
            state.button.setAttribute('aria-pressed', String(active));
            state.scene.classList.toggle('stress-inactive', !active);
        }

        const caption = selected.scene.querySelector('figcaption');
        stressStatus.replaceChildren(...Array.from(caption.children, (line) => line.cloneNode(true)));
    });
}
