(() => {
    'use strict';

    const root = document.documentElement;
    const LANG_KEY = 'yg1110-lang';
    const GITHUB_USER = 'YeongGyu1110';
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------------------------------------------------------
       언어 전환: html[lang] 하나로 KO/EN 본문을 바꾼다
       --------------------------------------------------------- */
    const titles = {
        ko: 'YG1110 데이터시트 — YeongGyu1110 포트폴리오',
        en: 'YG1110 Data Sheet — YeongGyu1110 Portfolio',
    };

    function setLang(lang) {
        if (lang !== 'ko' && lang !== 'en') lang = 'ko';
        root.lang = lang;
        document.title = titles[lang];

        try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* 저장 불가 환경은 무시 */ }

        const altKey = lang === 'ko' ? 'altKo' : 'altEn';
        document.querySelectorAll('img[data-alt-ko]').forEach(img => {
            img.alt = img.dataset[altKey];
        });

        document.querySelectorAll('[data-set-lang]').forEach(btn => {
            btn.setAttribute('aria-pressed', String(btn.dataset.setLang === lang));
        });

        document.dispatchEvent(new CustomEvent('yg:lang'));
    }

    document.querySelectorAll('[data-set-lang]').forEach(btn => {
        btn.addEventListener('click', () => setLang(btn.dataset.setLang));
    });
    setLang(root.lang);

    /* ---------------------------------------------------------
       PDF 저장: 브라우저 인쇄 창을 연다 (대상: PDF로 저장)
       --------------------------------------------------------- */
    const drawTargets = document.querySelectorAll('.js-draw');
    const finishDrawing = () => drawTargets.forEach(el => el.classList.add('is-drawn'));

    document.querySelector('[data-action="print"]')?.addEventListener('click', () => {
        finishDrawing();
        window.print();
    });
    window.addEventListener('beforeprint', finishDrawing);

    /* ---------------------------------------------------------
       현재 페이지 표시
       --------------------------------------------------------- */
    const sheets = [...document.querySelectorAll('.sheet')];
    const pageCurrent = document.querySelector('[data-page-current]');
    const pageTotal = document.querySelector('[data-page-total]');
    if (pageTotal) pageTotal.textContent = String(sheets.length);

    if (pageCurrent && 'IntersectionObserver' in window) {
        const pageObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    pageCurrent.textContent = String(sheets.indexOf(entry.target) + 1);
                }
            });
        }, { rootMargin: '-50% 0px -50% 0px' });
        sheets.forEach(sheet => pageObserver.observe(sheet));
    }

    /* ---------------------------------------------------------
       핀 ↔ 표 연동: 같은 data-pin을 가진 요소를 함께 강조
       --------------------------------------------------------- */
    const pinNodes = document.querySelectorAll('[data-pin]');
    const setHot = (pin, on) => {
        document.querySelectorAll(`[data-pin="${pin}"]`).forEach(el => el.classList.toggle('is-hot', on));
    };

    pinNodes.forEach(el => {
        const pin = el.dataset.pin;
        el.addEventListener('pointerenter', () => setHot(pin, true));
        el.addEventListener('pointerleave', () => setHot(pin, false));
        el.addEventListener('focusin', () => setHot(pin, true));
        el.addEventListener('focusout', () => setHot(pin, false));
    });

    /* ---------------------------------------------------------
       모션: 도장, 타이밍 파형 그리기
       --------------------------------------------------------- */
    if (!reduceMotion && 'IntersectionObserver' in window) {
        root.classList.add('js-anim');

        const drawObserver = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-drawn');
                    drawObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.35 });
        drawTargets.forEach(el => drawObserver.observe(el));
    }

    /* ---------------------------------------------------------
       특성 그래프: 저장소 생성일 → 누적 저장소 수 (계단 곡선)
       처음엔 HTML에 넣어 둔 스냅숏으로 그리고, 실측이 오면 다시 그린다
       --------------------------------------------------------- */
    const chartBox = document.querySelector('[data-chart="repos"]');
    const chartText = {
        ko: {
            created: '생성',
            live: '라이브 사이트 있음',
            repo: '저장소만',
            desc: (n, live, a, b) => `${a}부터 ${b}까지 공개 저장소 ${n}개가 만들어졌고, 그중 ${live}개에 라이브 사이트가 있습니다.`,
        },
        en: {
            created: 'Created',
            live: 'Has a live site',
            repo: 'Repository only',
            desc: (n, live, a, b) => `${n} public repositories were created from ${a} to ${b}; ${live} of them have a live site.`,
        },
    };
    let chartRows = [];

    try {
        const snapshot = JSON.parse(document.getElementById('repo-snapshot')?.textContent || '[]');
        chartRows = snapshot.map(([date, live, name]) => ({ date, live: Boolean(live), name }));
    } catch (e) {
        chartRows = [];
    }

    function renderChart() {
        if (!chartBox || !chartRows.length) return;

        const svg = chartBox.querySelector('svg');
        const plot = chartBox.querySelector('[data-chart-plot]');
        const text = chartText[root.lang] || chartText.ko;
        const L = 30, R = 584, T = 8, B = 80;
        const f = n => n.toFixed(1);
        const day = s => Date.parse(`${s}T00:00:00Z`);

        const first = new Date(day(chartRows[0].date));
        const start = Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), 1);
        const end = Math.max(Date.now(), day(chartRows[chartRows.length - 1].date));
        const x = ms => L + ((ms - start) / (end - start)) * (R - L);
        const max = Math.max(10, Math.ceil(chartRows.length / 10) * 10);
        const y = v => B - (v / max) * (B - T);

        let out = '';
        for (let v = 0; v <= max; v += 10) {
            out += `<line class="c-grid${v === 0 ? ' c-base' : ''}" x1="${L}" x2="${R}" y1="${f(y(v))}" y2="${f(y(v))}"/>`;
            out += `<text class="c-tick" x="${L - 5}" y="${f(y(v) + 2.6)}" text-anchor="end">${v}</text>`;
        }

        // 분기마다 날짜 눈금
        let yy = first.getUTCFullYear();
        let mm = Math.ceil(first.getUTCMonth() / 3) * 3;
        for (;;) {
            if (mm >= 12) { mm -= 12; yy += 1; }
            const ms = Date.UTC(yy, mm, 1);
            if (ms > end) break;
            const xt = f(x(ms));
            out += `<line class="c-base" x1="${xt}" x2="${xt}" y1="${B}" y2="${B + 3}"/>`;
            out += `<text class="c-tick" x="${xt}" y="${B + 12}" text-anchor="middle">${yy}.${String(mm + 1).padStart(2, '0')}</text>`;
            mm += 3;
        }

        let d = `M${L},${f(y(0))}`;
        chartRows.forEach((row, i) => { d += ` H${f(x(day(row.date)))} V${f(y(i + 1))}`; });
        d += ` H${R}`;
        out += `<path class="c-line" d="${d}"/>`;

        chartRows.forEach((row, i) => {
            out += `<circle class="c-dot${row.live ? ' is-live' : ''}" data-i="${i}" cx="${f(x(day(row.date)))}" cy="${f(y(i + 1))}" r="3.4"/>`;
        });
        chartRows.forEach((row, i) => {
            out += `<circle class="c-hit" data-i="${i}" cx="${f(x(day(row.date)))}" cy="${f(y(i + 1))}" r="7"/>`;
        });

        out += `<text class="c-end" x="${R + 6}" y="${f(y(chartRows.length) + 3)}">${chartRows.length}</text>`;
        out += `<g class="c-key">`
            + `<circle class="c-dot is-live" cx="${L + 10}" cy="${T + 13}" r="3.4"/><text x="${L + 17}" y="${T + 15.4}">LIVE SITE</text>`
            + `<circle class="c-dot" cx="${L + 72}" cy="${T + 13}" r="3.4"/><text x="${L + 79}" y="${T + 15.4}">REPO ONLY</text>`
            + `</g>`;

        plot.innerHTML = out;

        const liveCount = chartRows.filter(row => row.live).length;
        const desc = svg.querySelector('[data-chart-desc]');
        if (desc) desc.textContent = text.desc(chartRows.length, liveCount, chartRows[0].date, chartRows[chartRows.length - 1].date);

        const tbody = document.querySelector('[data-chart-table] tbody');
        if (tbody) {
            tbody.replaceChildren(...chartRows.map(row => {
                const tr = document.createElement('tr');
                [row.name, row.date, row.live ? 'yes' : 'no'].forEach(value => {
                    const td = document.createElement('td');
                    td.textContent = value;
                    tr.append(td);
                });
                return tr;
            }));
        }
    }

    if (chartBox) {
        const svg = chartBox.querySelector('svg');
        const tip = chartBox.querySelector('.chart-tip');

        const hideTip = () => {
            tip.hidden = true;
            chartBox.querySelectorAll('.c-dot.is-active').forEach(el => el.classList.remove('is-active'));
        };

        const showTip = i => {
            const row = chartRows[i];
            const dot = chartBox.querySelector(`[data-chart-plot] > .c-dot[data-i="${i}"]`);
            if (!row || !dot) return;
            hideTip();
            dot.classList.add('is-active');

            const text = chartText[root.lang] || chartText.ko;
            const name = document.createElement('b');
            name.textContent = row.name;
            const created = document.createElement('span');
            created.textContent = `${text.created} ${row.date}`;
            const state = document.createElement('span');
            state.className = row.live ? 'tip-live' : '';
            state.textContent = row.live ? `● ${text.live}` : `○ ${text.repo}`;
            tip.replaceChildren(name, created, document.createElement('br'), state);

            const vb = svg.viewBox.baseVal;
            const sb = svg.getBoundingClientRect();
            const bb = chartBox.getBoundingClientRect();
            const cx = Number(dot.getAttribute('cx'));
            const cy = Number(dot.getAttribute('cy'));
            tip.style.left = `${sb.left - bb.left + (cx * sb.width) / vb.width}px`;
            tip.style.top = `${sb.top - bb.top + (cy * sb.height) / vb.height}px`;
            tip.classList.toggle('flip', cx > vb.width * 0.78);
            tip.classList.toggle('below', cy < 45);
            tip.hidden = false;
        };

        chartBox.addEventListener('pointerover', e => {
            const hit = e.target.closest('.c-hit');
            if (hit) showTip(Number(hit.dataset.i));
        });
        chartBox.addEventListener('pointerout', e => {
            if (e.target.closest('.c-hit')) hideTip();
        });
    }

    renderChart();
    document.addEventListener('yg:lang', renderChart);

    /* ---------------------------------------------------------
       전기적 특성: GitHub API로 실측 (실패하면 기준값 유지)
       --------------------------------------------------------- */
    const statEls = {};
    document.querySelectorAll('[data-stat]').forEach(el => {
        (statEls[el.dataset.stat] ||= []).push(el);
    });

    const setStat = (key, value, live = true) => {
        if (!Number.isFinite(value)) return;
        (statEls[key] || []).forEach(el => {
            el.textContent = value.toLocaleString('en-US');
            el.classList.toggle('is-live', live);
        });
    };

    setStat('projects', document.querySelectorAll('[data-app]').length, false);

    const pad = n => String(n).padStart(2, '0');
    const markMeasured = () => {
        const d = new Date();
        const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
        document.querySelectorAll('[data-measured]').forEach(el => { el.textContent = stamp; });
        document.querySelectorAll('.live-note').forEach(el => el.classList.add('is-live'));
    };

    const fetchJson = url => fetch(url, { headers: { Accept: 'application/vnd.github+json' } })
        .then(res => (res.ok ? res.json() : Promise.reject(res.status)));

    fetchJson(`https://api.github.com/users/${GITHUB_USER}/repos?per_page=100`)
        .then(repos => {
            const own = repos.filter(repo => !repo.fork);
            const live = new Set(own.filter(repo =>
                repo.has_pages || (repo.homepage && !repo.homepage.includes('github.com'))));
            setStat('repos', own.length);
            setStat('sites', live.size);
            markMeasured();

            chartRows = own
                .map(repo => ({ date: repo.created_at.slice(0, 10), live: live.has(repo), name: repo.name }))
                .sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
            renderChart();
        })
        .catch(() => { });

    fetchJson(`https://api.github.com/search/commits?q=author:${GITHUB_USER}&per_page=1`)
        .then(data => {
            setStat('commits', data.total_count);
            markMeasured();
        })
        .catch(() => { });
})();
