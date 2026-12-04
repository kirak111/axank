
// =====================================
// ESTRELLAS DEL UNIVERSO
// =====================================

const cv = document.getElementById('stars');
const cx = cv ? cv.getContext('2d') : null;

let stars = [];
let shootingStar = null;

const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
).matches;

function resizeStars() {
    if (!cv || !cx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    cv.width = window.innerWidth * dpr;
    cv.height = window.innerHeight * dpr;

    stars = Array.from(
        { length: Math.round(window.innerWidth * window.innerHeight / 5000) },
        () => ({
            x: Math.random() * cv.width,
            y: Math.random() * cv.height,
            r: (Math.random() * 1.4 + 0.3) * dpr,
            p: Math.random() * 6.28,
            v: 0.4 + Math.random() * 1.6
        })
    );
}

function drawStars(time = 0) {
    if (!cx || !cv) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    cx.clearRect(0, 0, cv.width, cv.height);

    for (const star of stars) {
        cx.globalAlpha = 0.35 + 0.65 *
            Math.abs(Math.sin(star.p + time / 1000 * star.v));

        cx.fillStyle = 'white';
        cx.beginPath();
        cx.arc(star.x, star.y, star.r, 0, 6.28);
        cx.fill();
    }

    // Estrellas fugaces
    if (!shootingStar && Math.random() < 0.006) {
        shootingStar = {
            x: Math.random() * cv.width * 0.8,
            y: Math.random() * cv.height * 0.4,
            life: 0
        };
    }

    if (shootingStar) {
        cx.globalAlpha = 1 - shootingStar.life / 60;
        cx.strokeStyle = '#ffd0dc';
        cx.lineWidth = 2 * dpr;

        cx.beginPath();
        cx.moveTo(shootingStar.x, shootingStar.y);
        cx.lineTo(
            shootingStar.x - 60 * dpr,
            shootingStar.y - 30 * dpr
        );
        cx.stroke();

        shootingStar.x += 14 * dpr;
        shootingStar.y += 7 * dpr;

        shootingStar.life++;

        if (shootingStar.life > 60) {
            shootingStar = null;
        }
    }

    cx.globalAlpha = 1;

    if (!reducedMotion) {
        requestAnimationFrame(drawStars);
    }
}

window.addEventListener('resize', resizeStars);

resizeStars();

if (reducedMotion) {
    drawStars();
} else {
    requestAnimationFrame(drawStars);
}


// =====================================
// GIFS EN POSICIONES ALEATORIAS
// =====================================

function placeGifs() {
    const gifs = document.querySelectorAll('.gif-random');

    gifs.forEach((gif, index) => {
        const positions = [
            { top: '22%', left: '5%' },
            { top: '35%', right: '5%' },
            { bottom: '30%', left: '8%' },
            { bottom: '18%', right: '8%' }
        ];

        const position = positions[index % positions.length];

        Object.assign(gif.style, position);
    });
}

placeGifs();


// =====================================
// CORAZONES AL TOCAR LA PANTALLA
// =====================================

document.addEventListener('click', (event) => {
    if (event.target.closest('button, a, input')) return;

    const heart = document.createElement('span');

    heart.className = 'floating-heart';
    heart.textContent = '♥';

    heart.style.left = event.clientX + 'px';
    heart.style.top = event.clientY + 'px';

    document.body.appendChild(heart);

    setTimeout(() => {
        heart.remove();
    }, 1600);
});


// =====================================
// VISOR DE FOTOGRAFIAS
// =====================================

const viewer = document.createElement('div');

viewer.className = 'photo-viewer';

viewer.innerHTML = `
    <button class="viewer-close" aria-label="Cerrar">×</button>
    <img src="" alt="Fotografía ampliada">
`;

document.body.appendChild(viewer);

const viewerImage = viewer.querySelector('img');

document.querySelectorAll('.photo-slot img').forEach((photo) => {
    photo.addEventListener('click', () => {
        if (photo.hidden || !photo.src) return;

        viewerImage.src = photo.src;
        viewerImage.alt = photo.alt;

        viewer.classList.add('show');
    });
});

viewer.addEventListener('click', () => {
    viewer.classList.remove('show');
});


// =====================================
// MUSICA SINTETIZADA DE LAS PAGINAS
// =====================================

const hz = note => 440 * Math.pow(2, (note - 69) / 12);

const TRACKS = {
    amor: {
        bpm: 76,
        wave: 'triangle',
        chords: [
            [48, 52, 55],
            [45, 48, 52],
            [41, 45, 48],
            [43, 47, 50]
        ],
        mel: [
            72, 76, 79, 76,
            69, 72, 76, 72,
            65, 69, 72, 69,
            67, 71, 74, 71
        ]
    },

    recuerdos: {
        bpm: 64,
        wave: 'sine',
        chords: [
            [50, 54, 57],
            [47, 50, 54],
            [43, 47, 50],
            [45, 49, 52]
        ],
        mel: [
            74, 0, 78, 81,
            71, 0, 74, 78,
            67, 0, 71, 74,
            73, 76, 0, 81
        ]
    },

    promesa: {
        bpm: 88,
        wave: 'triangle',
        chords: [
            [45, 48, 52],
            [41, 45, 48],
            [48, 52, 55],
            [43, 47, 50]
        ],
        mel: [
            69, 72, 76, 81,
            77, 76, 72, 69,
            72, 76, 79, 76,
            74, 71, 67, 71
        ]
    }
};

let audioContext = null;
let masterGain = null;
let synthTimer = null;
let currentTrack = null;
let synthBeat = 0;
let muted = false;

function startAudioContext() {
    if (!audioContext) {
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) return false;

        audioContext = new AudioContextClass();

        masterGain = audioContext.createGain();
        masterGain.gain.value = 0.35;

        masterGain.connect(audioContext.destination);
    }

    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }

    return true;
}

function playTone(note, time, duration, wave, volume) {
    if (!audioContext || !masterGain) return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = wave;
    oscillator.frequency.value = hz(note);

    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.03);
    gain.gain.exponentialRampToValueAtTime(
        0.0001,
        time + duration
    );

    oscillator.connect(gain);
    gain.connect(masterGain);

    oscillator.start(time);
    oscillator.stop(time + duration + 0.05);
}

function stopSynth() {
    clearInterval(synthTimer);
    synthTimer = null;
    currentTrack = null;
}

function playSynth(name) {
    stopSynth();

    if (!TRACKS[name]) return;
    if (!startAudioContext()) return;

    const track = TRACKS[name];
    const beatDuration = 60 / track.bpm;

    currentTrack = name;
    synthBeat = 0;

    function step() {
        if (muted || audioContext.state !== 'running') {
            synthBeat++;
            return;
        }

        const time = audioContext.currentTime + 0.05;
        const index = synthBeat % 16;
        const bar = Math.floor(index / 4) % 4;

        if (index % 4 === 0) {
            track.chords[bar].forEach(note => {
                playTone(note, time, beatDuration * 4.2, 'sine', 0.06);
            });
        }

        const note = track.mel[index];

        if (note) {
            playTone(note, time, beatDuration * 1.8, track.wave, 0.12);
        }

        synthBeat++;
    }

    step();

    synthTimer = setInterval(step, beatDuration * 1000);
}


// =====================================
// MUSICA DE LAS PAGINAS INTERIORES
// =====================================

const pageTrack = document.body.dataset.track;

if (pageTrack) {
    const audioFile = document.body.dataset.audio;
    const tapMessage = document.getElementById('tap');
    const muteButtons = document.querySelectorAll('.mute');

    let pageAudio = null;
    let usingSynth = false;

    if (audioFile) {
        pageAudio = new Audio(audioFile);
        pageAudio.loop = true;
        pageAudio.volume = 0.7;

        pageAudio.addEventListener('error', () => {
            if (!usingSynth) {
                usingSynth = true;
                playSynth(pageTrack);
            }
        });

        pageAudio.addEventListener('canplay', () => {
            if (tapMessage) tapMessage.classList.add('off');
        });
    } else {
        usingSynth = true;
    }

    function startPageMusic() {
        if (muted) return;

        if (usingSynth) {
            if (!synthTimer) playSynth(pageTrack);
            return;
        }

        if (pageAudio && pageAudio.paused) {
            pageAudio.play().catch(() => {});
        }
    }

    document.addEventListener('pointerdown', startPageMusic, { once: true });
    document.addEventListener('keydown', startPageMusic, { once: true });

    if (tapMessage) {
        setInterval(() => {
            const playing = usingSynth
                ? !!synthTimer
                : pageAudio && !pageAudio.paused;

            tapMessage.classList.toggle('off', !!playing);
        }, 400);
    }

    muteButtons.forEach(button => {
        button.addEventListener('click', () => {
            muted = !muted;

            if (pageAudio) {
                pageAudio.muted = muted;
            }

            if (masterGain) {
                masterGain.gain.value = muted ? 0 : 0.35;
            }

            button.textContent = muted
                ? '♪ Activar música'
                : '♪ Silenciar';

            if (!muted) {
                startPageMusic();
            }
        });
    });
}


// =====================================
// REPRODUCTOR DE VINILO
// =====================================

// Cambia los títulos y archivos por tus canciones.

const VINYL_SONGS = [
    {
        title: 'esta cancion me recuerda a vos uwu',
        file: 'diabla.mp3.mp3'
    },
    {
        title: 'Una canción pa ti nena que ya tu sabe q te amo ',
        file: 'kemuri.mp3'
    },
    {
        title: 'error3',
        file: 'error3.mp3.mp3'
    },
    {
        title: 'La canción especial',
        file: 'lpeep.mp3.mp3'
    }
];

const vinylAudio = document.getElementById('vinyl-audio');
const record = document.querySelector('.record');

if (vinylAudio && record) {

    const recordButton = document.getElementById('record-button');
    const playButton = document.getElementById('play-song');
    const previousButton = document.getElementById('previous-song');
    const nextButton = document.getElementById('next-song');
    const volume = document.getElementById('vinyl-volume');

    const songName = document.getElementById('vinyl-song');
    const status = document.getElementById('vinyl-status');

    const playlist = document.getElementById('playlist');
    const playlistItems = document.getElementById('playlist-items');
    const playlistToggle = document.getElementById('toggle-playlist');

    let currentSong = 0;

    vinylAudio.volume = Number(volume.value);

    // Crear lista de canciones
    VINYL_SONGS.forEach((song, index) => {
        const item = document.createElement('button');

        item.className = 'playlist-item';
        item.textContent = (index + 1) + '. ' + song.title;

        item.addEventListener('click', () => {
            loadSong(index, true);
        });

        playlistItems.appendChild(item);
    });

    function updatePlaylist() {
        const items = playlistItems.querySelectorAll('.playlist-item');

        items.forEach((item, index) => {
            item.classList.toggle('active', index === currentSong);
        });
    }

    function updatePlayer() {
        const song = VINYL_SONGS[currentSong];

        songName.textContent = song.title;

        updatePlaylist();
    }

    function loadSong(index, autoplay = false) {
        currentSong = (index + VINYL_SONGS.length) % VINYL_SONGS.length;

        vinylAudio.pause();
        vinylAudio.src = VINYL_SONGS[currentSong].file;
        vinylAudio.load();

        updatePlayer();

        if (autoplay) {
            playVinyl();
        } else {
            record.classList.remove('playing');
            playButton.textContent = '▶';
            status.textContent = 'Canción seleccionada';
        }
    }

    function playVinyl() {
        if (!vinylAudio.src) {
            loadSong(currentSong);
        }

        vinylAudio.play().then(() => {
            record.classList.add('playing');
            playButton.textContent = 'Ⅱ';
            status.textContent = 'Reproduciendo ahora ♪';
        }).catch(() => {
            status.textContent = 'No se pudo reproducir. Revisa el archivo de música.';
            record.classList.remove('playing');
            playButton.textContent = '▶';
        });
    }

    function pauseVinyl() {
        vinylAudio.pause();

        record.classList.remove('playing');
        playButton.textContent = '▶';
        status.textContent = 'Música pausada';
    }

    function toggleVinyl() {
        if (vinylAudio.paused) {
            playVinyl();
        } else {
            pauseVinyl();
        }
    }

    recordButton.addEventListener('click', toggleVinyl);
    playButton.addEventListener('click', toggleVinyl);

    previousButton.addEventListener('click', () => {
        loadSong(currentSong - 1, true);
    });

    nextButton.addEventListener('click', () => {
        loadSong(currentSong + 1, true);
    });

    // Pasar a la siguiente canción automáticamente
    vinylAudio.addEventListener('ended', () => {
        loadSong(currentSong + 1, true);
    });

    // Control del volumen
    volume.addEventListener('input', () => {
        vinylAudio.volume = Number(volume.value);
    });

    // Mostrar u ocultar la lista
    playlistToggle.addEventListener('click', () => {
        playlist.classList.toggle('show');
    });

    loadSong(0);
}
