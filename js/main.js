const glow = document.querySelector('.cursor-glow');

let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;
let curX = mouseX;
let curY = mouseY;
const speed = 0.08;

document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
});

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!prefersReducedMotion) {
    function animate() {
        curX += (mouseX - curX) * speed;
        curY += (mouseY - curY) * speed;
        glow.style.transform = `translate(${curX}px, ${curY}px) translate(-50%, -50%)`;
        requestAnimationFrame(animate);
    }
    animate();
} else {
    glow.style.display = 'none';
}

document.addEventListener('mouseleave', () => {
    glow.style.opacity = '0';
});

document.addEventListener('mouseenter', () => {
    glow.style.opacity = '0.8';
});

document.addEventListener("DOMContentLoaded", () => {
    const archiveBanner = document.querySelector('.archive-banner');
    const archiveGrid = document.querySelector('.archive-bg-grid');

    if (archiveBanner && archiveGrid) {
        let gridPosX = 0;
        let gridPosY = 0;

        let currentVelocity = 0.5;
        const normalVelocity = 0.5;
        const hoverVelocity = 1.5;

        let isHoveringArchive = false;

        archiveBanner.addEventListener('mouseenter', () => {
            isHoveringArchive = true;
        });

        archiveBanner.addEventListener('mouseleave', () => {
            isHoveringArchive = false;
        });


        let isArchiveVisible = false;

        const observerOptions = {
            root: null,
            rootMargin: "50px",
            threshold: 0
        };

        const archiveObserver = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting) {
                if (!isArchiveVisible) {
                    isArchiveVisible = true;
                    animateArchiveGrid(); 
                }
            } else {
                isArchiveVisible = false; 
            }
        }, observerOptions);

        archiveObserver.observe(archiveBanner);

        function animateArchiveGrid() {
            if (!isArchiveVisible || prefersReducedMotion) return; 

            const targetVelocity = isHoveringArchive ? hoverVelocity : normalVelocity;
            currentVelocity += (targetVelocity - currentVelocity) * 0.05;

            gridPosX = (gridPosX - currentVelocity) % 40;
            gridPosY = (gridPosY + currentVelocity) % 40;

            archiveGrid.style.backgroundPosition = `${gridPosX}px ${gridPosY}px`;

            requestAnimationFrame(animateArchiveGrid);
        }
        
    }
});

document.addEventListener("DOMContentLoaded", () => {
    const marqueeObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            const tracks = entry.target.querySelectorAll('.marquee-track');
            if (entry.isIntersecting) {
                tracks.forEach(track => track.style.animationPlayState = 'running');
            } else {
                tracks.forEach(track => track.style.animationPlayState = 'paused');
            }
        });
    }, { rootMargin: "50px" });

    document.querySelectorAll('.tech-marquee').forEach(el => {
        marqueeObserver.observe(el);
    });
});

document.addEventListener("DOMContentLoaded", () => {
    const topLinks = document.querySelectorAll('a[href="#top"]');

    topLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();

            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });

            document.body.setAttribute('tabindex', '-1');
            document.body.focus({ preventScroll: true });
            
            document.body.addEventListener('blur', () => {
                document.body.removeAttribute('tabindex');
            }, { once: true });
        });
    });
});

document.addEventListener("DOMContentLoaded", () => {
    const internalLinks = document.querySelectorAll('.skip-link, .scroll-down');

    internalLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            const targetId = this.getAttribute('href');
            const targetElement = document.querySelector(targetId);

            if (targetElement) {
                e.preventDefault();

                targetElement.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });

                targetElement.focus({ preventScroll: true });
            }
        });
    });
});

// 메인 프로필 수치: 프로젝트 아카이브와 GitHub 공개 데이터를 기준으로 갱신한다.
// 요청이 실패하면 index.html에 적힌 기본값이 그대로 유지된다.
document.addEventListener("DOMContentLoaded", () => {
    const GITHUB_USER = 'YeongGyu1110';
    const statElements = {};

    document.querySelectorAll('.stat-value[data-stat]').forEach(el => {
        statElements[el.dataset.stat] = el;
    });

    if (Object.keys(statElements).length === 0) return;

    const setStat = (key, value) => {
        if (statElements[key] && Number.isFinite(value)) {
            statElements[key].textContent = value.toLocaleString('en-US');
        }
    };

    const fetchJson = (url) => fetch(url).then(res => res.ok ? res.json() : Promise.reject(res.status));

    // 프로젝트 아카이브(projects/)에 등록된 카드 수
    fetch('projects/')
        .then(res => res.ok ? res.text() : Promise.reject(res.status))
        .then(html => {
            const doc = new DOMParser().parseFromString(html, 'text/html');
            setStat('projects', doc.querySelectorAll('.project-card').length);
        })
        .catch(() => {});

    // 포크를 제외한 공개 저장소 수와, 그중 웹으로 배포된 저장소 수
    fetchJson(`https://api.github.com/users/${GITHUB_USER}/repos?per_page=100`)
        .then(repos => {
            const ownRepos = repos.filter(repo => !repo.fork);
            const liveSites = ownRepos.filter(repo =>
                repo.has_pages || (repo.homepage && !repo.homepage.includes('github.com'))
            );

            setStat('repos', ownRepos.length);
            setStat('sites', liveSites.length);
        })
        .catch(() => {});

    // 공개 저장소에 작성한 전체 커밋 수
    fetchJson(`https://api.github.com/search/commits?q=author:${GITHUB_USER}&per_page=1`)
        .then(data => setStat('commits', data.total_count))
        .catch(() => {});
});
