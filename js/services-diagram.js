// The line makes one full clockwise turn when the diagram scrolls into view,
// revealing each service as it passes. After that it follows the cursor.
// The service the line points at is highlighted. Tune the motion here.
const SWEEP_DURATION = 3; // seconds for the full 360 degree turn
const SWEEP_EASE = 'power1.inOut';
const SWEEP_SCROLL_START = 'center 75%'; // diagram center reaches 75% of the viewport height
const FOLLOW_DURATION = 0.2; // seconds the line takes to catch up with the cursor

class RotatingServicesDiagram {
    constructor(parentSection) {
        this.parentSection = parentSection;
        this.rotatingElements = parentSection.querySelectorAll('.diagram_rotating_line, .diagram_central_circle');
        this.services = Array.from(parentSection.querySelectorAll('.service_content'));

        // The first value of data-angles is where the line enters a service's slice.
        // Slices are measured clockwise from the first service, where the sweep starts.
        const sliceStarts = this.services.map(service => parseFloat(service.dataset.angles));
        this.startAngle = sliceStarts[0];
        this.sliceOffsets = sliceStarts.map(angle => (angle - this.startAngle + 360) % 360);

        // Where the line points, in degrees. Keeps counting past 360 so it never spins back.
        this.angle = this.startAngle;
        gsap.set(this.rotatingElements, { rotation: this.angle });

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            this.revealUpTo(360);
            this.render();
            this.followCursor();
            return;
        }

        ScrollTrigger.create({
            trigger: parentSection,
            start: SWEEP_SCROLL_START,
            once: true,
            onEnter: () => this.playSweep()
        });
    }

    playSweep() {
        gsap.to(this, {
            angle: this.startAngle + 360,
            duration: SWEEP_DURATION,
            ease: SWEEP_EASE,
            onUpdate: () => {
                this.revealUpTo(this.angle - this.startAngle);
                this.render();
            },
            onComplete: () => this.followCursor()
        });
    }

    followCursor() {
        document.addEventListener('mousemove', (e) => {
            const rect = this.parentSection.getBoundingClientRect();
            const deltaX = e.clientX - (rect.left + rect.width / 2);
            const deltaY = e.clientY - (rect.top + rect.height / 2);
            const cursorAngle = Math.atan2(deltaY, deltaX) * (180 / Math.PI);

            // Turn the short way round from wherever the line is now
            const turn = gsap.utils.wrap(-180, 180, cursorAngle - this.angle);

            gsap.to(this, {
                angle: this.angle + turn,
                duration: FOLLOW_DURATION,
                ease: 'power2.out',
                overwrite: true,
                onUpdate: () => this.render()
            });
        });
    }

    revealUpTo(sweptAngle) {
        this.services.forEach((service, i) => {
            if (sweptAngle >= this.sliceOffsets[i]) {
                service.classList.add('revealed');
            }
        });
    }

    render() {
        gsap.set(this.rotatingElements, { rotation: this.angle });

        // The line is in the slice whose start it passed most recently
        const sliceAngle = gsap.utils.wrap(0, 360, this.angle - this.startAngle);
        let activeIndex = 0;

        this.sliceOffsets.forEach((offset, i) => {
            if (offset <= sliceAngle && offset >= this.sliceOffsets[activeIndex]) {
                activeIndex = i;
            }
        });

        this.services.forEach((service, i) => {
            service.classList.toggle('active', i === activeIndex);
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const diagramSection = document.querySelector('.services_diagram_section .diagram_content');

    if (diagramSection && window.innerWidth > 991) {
        // Fix the transform-origin for the rotating line
        const rotatingLine = document.querySelector('.diagram_rotating_line');
        if (rotatingLine) {
            // Override flex centering and position the line manually
            rotatingLine.style.position = 'absolute';
            rotatingLine.style.left = '50%';
            rotatingLine.style.top = '50%';

            // Set transform-origin to rotate from left edge (start of line)
            rotatingLine.style.transformOrigin = '0% 50%';

            // Reset any flex-related positioning
            rotatingLine.style.margin = '0';
        }

        const diagram = new RotatingServicesDiagram(diagramSection);

        gsap.to('.diagram_central_dot', {
            scale: 1.2,
            duration: 2,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut"
        });
    }
});
