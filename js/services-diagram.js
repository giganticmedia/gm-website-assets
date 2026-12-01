// The line makes one full clockwise turn when the diagram scrolls into view,
// revealing each service as it passes. Tune the sweep here.
const SWEEP_DURATION = 4; // seconds for the full 360 degree turn
const SWEEP_EASE = 'power1.inOut';
const SWEEP_SCROLL_START = 'center 75%'; // diagram center reaches 75% of the viewport height

class RotatingServicesDiagram {
    constructor(parentSection) {
        this.rotatingElements = parentSection.querySelectorAll('.diagram_rotating_line, .diagram_central_circle');
        this.services = Array.from(parentSection.querySelectorAll('.service_content'));

        // The first value of data-angles is where the line enters a service's slice.
        // The sweep starts on the first service and each one is revealed that many degrees in.
        const sliceStarts = this.services.map(service => parseFloat(service.dataset.angles));
        this.startAngle = sliceStarts[0];
        this.revealOffsets = sliceStarts.map(angle => (angle - this.startAngle + 360) % 360);

        gsap.set(this.rotatingElements, { rotation: this.startAngle });

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            this.render(360);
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
        const sweep = { angle: 0 };

        gsap.to(sweep, {
            angle: 360,
            duration: SWEEP_DURATION,
            ease: SWEEP_EASE,
            onUpdate: () => this.render(sweep.angle)
        });
    }

    render(sweptAngle) {
        gsap.set(this.rotatingElements, {
            rotation: this.startAngle + sweptAngle
        });

        this.services.forEach((service, i) => {
            if (sweptAngle >= this.revealOffsets[i]) {
                service.classList.add('revealed');
            }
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
