// Cinematic 3D night background for #bgCanvas
function setupNightScene(canvasId = 'bgCanvas') {
	const canvas = document.getElementById(canvasId);
	if (!canvas) return;

	const orbCount = 18;
	const orbs = [];
	for (let i = 0; i < orbCount; i++) {
		const geometry = new THREE.SphereGeometry(2 + Math.random() * 2, 32, 32);
		const material = new THREE.MeshBasicMaterial({
			color: new THREE.Color().setHSL(Math.random(), 1, 0.6),
			transparent: true,
			opacity: 0.7
		});
		const orb = new THREE.Mesh(geometry, material);
		orb.position.set(
			(Math.random() - 0.5) * 40,
			(Math.random() - 0.5) * 24,
			(Math.random() - 0.5) * 30
		);
		scene.add(orb);
		orbs.push(orb);
	}

	// Soft bloom effect (postprocessing)
	// Requires EffectComposer and UnrealBloomPass from three.js examples
	let composer, bloomPass;
	if (THREE.EffectComposer && THREE.UnrealBloomPass && THREE.RenderPass) {
		composer = new THREE.EffectComposer(renderer);
		composer.addPass(new THREE.RenderPass(scene, camera));
		bloomPass = new THREE.UnrealBloomPass(
			new THREE.Vector2(container.offsetWidth, container.offsetHeight),
			0.7, 0.6, 0.1
		);
		composer.addPass(bloomPass);
	}

	// Mouse parallax
	let mouseX = 0, mouseY = 0;
	container.addEventListener('mousemove', e => {
		const rect = container.getBoundingClientRect();
		mouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
		mouseY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
	});

	// Animation loop
	const clock = new THREE.Clock();
	function animate() {
		requestAnimationFrame(animate);
		const t = clock.getElapsedTime();
		camera.position.x = mouseX * 10;
		camera.position.y = mouseY * 6;
		camera.lookAt(0, 0, 0);

		// Animate orbs
		orbs.forEach((orb, i) => {
			orb.position.x += Math.sin(t + i) * 0.02;
			orb.position.y += Math.cos(t + i * 1.2) * 0.02;
		});

		if (composer) {
			composer.render();
		} else {
			renderer.render(scene, camera);
		}
	}
	animate();

	// Responsive resize
	window.addEventListener('resize', () => {
		renderer.setSize(container.offsetWidth, container.offsetHeight);
		camera.aspect = container.offsetWidth / container.offsetHeight;
		camera.updateProjectionMatrix();
		if (composer) composer.setSize(container.offsetWidth, container.offsetHeight);
	});
}

// Initialize background scene after DOM loads
window.addEventListener('DOMContentLoaded', () => setupBackgroundScene('bgCanvas'));
// 3D particles background with Three.js
const canvas = document.getElementById('bg3d');
let renderer, scene, camera, particles = [], particleCount = 100;

function init3D() {
	renderer = new THREE.WebGLRenderer({ canvas, alpha: true });
	renderer.setSize(window.innerWidth, window.innerHeight);
	scene = new THREE.Scene();
	camera = new THREE.PerspectiveCamera(75, window.innerWidth/window.innerHeight, 0.1, 1000);
	camera.position.z = 80;

	// Particle geometry
	const geometry = new THREE.SphereGeometry(0.7, 8, 8);
	for (let i = 0; i < particleCount; i++) {
		const color = new THREE.Color().setHSL(Math.random(), 1, 0.6);
		const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5 + Math.random() * 0.5 });
		const particle = new THREE.Mesh(geometry, material);
		particle.position.x = (Math.random() - 0.5) * 120;
		particle.position.y = (Math.random() - 0.5) * 80;
		particle.position.z = (Math.random() - 0.5) * 80;
		scene.add(particle);
		particles.push(particle);
	}
	animate3D();
}

function animate3D() {
	requestAnimationFrame(animate3D);
	const t = Date.now() * 0.001;
	const scrollY = window.scrollY || window.pageYOffset;
	const scrollFactor = 1 + scrollY / window.innerHeight;
	particles.forEach((p, i) => {
		// Smooth position animation
		p.position.x += Math.sin(t + i) * 0.01 * scrollFactor;
		p.position.y += Math.cos(t + i) * 0.01 * scrollFactor;
		// 3D transition effect: move particles toward center on scroll
		p.position.z = 80 - scrollY * 0.2 + Math.sin(t + i) * 10;
		// Smooth scale transition
		const scale = 1 + 0.3 * Math.sin(t * 1.5 + i);
		p.scale.set(scale, scale, scale);
		// Smooth opacity transition
		if (p.material.transparent) {
			p.material.opacity = 0.5 + 0.5 * Math.abs(Math.sin(t + i));
		}
	});
	renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
	renderer.setSize(window.innerWidth, window.innerHeight);
	camera.aspect = window.innerWidth / window.innerHeight;
	camera.updateProjectionMatrix();
});

init3D();
// ...existing code...
// Tap/click image to animate name
document.getElementById('profileImg')?.addEventListener('click', function() {
	const nameElem = document.getElementById('nithinName');
	if (nameElem) {
		nameElem.classList.add('tap-animate');
		setTimeout(() => nameElem.classList.remove('tap-animate'), 700);
	}
});
// Tap/click image to animate name
document.getElementById('profileImg')?.addEventListener('click', function() {
	const nameElem = document.getElementById('nithinName');
	if (nameElem) {
		nameElem.classList.add('tap-animate');
		setTimeout(() => nameElem.classList.remove('tap-animate'), 700);
	}
});
// Smooth scroll for navigation links
document.querySelectorAll('nav a').forEach(link => {
	link.addEventListener('click', function(e) {
		e.preventDefault();
		const targetId = this.getAttribute('href').slice(1);
		const target = document.getElementById(targetId);
		if (target) {
			const rect = target.getBoundingClientRect();
			const scrollTop = window.scrollY || window.pageYOffset;
			const navHeight = document.querySelector('nav').offsetHeight || 60;
			window.scrollTo({
				top: rect.top + scrollTop - navHeight,
				behavior: 'smooth'
			});
		}
	});
});

// Highlight active nav link on scroll
const sections = document.querySelectorAll('main section');
const navLinks = document.querySelectorAll('nav a');

window.addEventListener('scroll', () => {
	let current = '';
	sections.forEach(section => {
		const sectionTop = section.offsetTop - 80;
		if (window.scrollY >= sectionTop) {
			current = section.getAttribute('id');
		}
	});
	navLinks.forEach(link => {
		link.classList.remove('active');
		if (link.getAttribute('href').slice(1) === current) {
			link.classList.add('active');
		}
	});
});

// Typing animation for title
const typingText = "PASSIONATE WEB DEVELOPER";
const typingElem = document.querySelector('.typing');
let typingIdx = 0;
function typeTitle() {
	if (typingElem && typingIdx <= typingText.length) {
		typingElem.textContent = typingText.slice(0, typingIdx);
		typingIdx++;
		setTimeout(typeTitle, 80);
	}
}
typeTitle();

// Section entrance animation
function revealSections() {
	document.querySelectorAll('.animated-section').forEach(section => {
		const rect = section.getBoundingClientRect();
		if (rect.top < window.innerHeight - 60) {
			section.classList.add('visible');
		}
	});
}
window.addEventListener('scroll', revealSections);
window.addEventListener('DOMContentLoaded', revealSections);
