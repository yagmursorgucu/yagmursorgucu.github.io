// Global state for Masonry instances
let galleryMasonry = null;
let workPageMasonry = { msnry: null };

// Global configuration
const CONFIG = {
    // Gallery page
    gallery: {
        totalImages: 26
    },
    // Work page - albums
   albums: [
    {
        // Editorial (magazine) layout.
        // Spread types: 'left' / 'right' = one picture with text beside it,
        // 'pair' = two staggered pictures, 'full' = one large centred picture,
        // 'offset' = big picture left + small picture lower right,
        // 'offset-reverse' = small picture upper left + big picture right,
        // 'duo' = two equal pictures side by side, 'wide' = full-width picture.
        // intro.image (optional) = full-width opening picture above the title.
        // intro.details (optional) = small line under the title, e.g. place and years.
        // Spreads can also take label / title / text for a small caption.
        // theme: 'zine' (optional) = paper spreads with taped-in prints (use 'pair' spreads);
        // add timeline: true for a line down the middle (use 'page' spreads, one per picture).
        // Image numbers refer to files in the folder (1 = 001.jpg).
        name: 'Passerby',
        year: '2025-2026',   // PLACEHOLDER - shown under the album on the Work page
        folder: 'albums/passerby',
        imageCount: 8,
        coverImage: '006',
        coverExtension: 'jpg',
        layout: 'editorial',
        intro: {
            title: 'Passerby',
            details: '2025-2026',
            text: 'Passerby grew out of a recurring feeling of never quite arriving. Following fleeting moments and places in transition, it reflects a sense of impermanence and uncertainty, with a somewhat indirect, detached way of experiencing the world. The photographs often leave things unresolved, mirroring an experience of moving through the world without ever fully grasping or settling into it.'
        },
        spreads: [
            { type: 'full', images: [1] },
            { type: 'full', images: [5] },
            { type: 'full', images: [2] },
            { type: 'full', images: [6] },
            { type: 'full', images: [3] },
            { type: 'full', images: [7] },
            { type: 'full', images: [4] },
            { type: 'full', images: [8] }
        ]
    },
    {
        name: 'Between Us',
        year: '2024',   // PLACEHOLDER - shown under the album on the Work page
        folder: 'albums/between',
        imageCount: 21,
        coverImage: '013',
        coverExtension: 'jpg',
        layout: 'editorial',
        intro: {
            image: 1,
            title: 'Between Us',
            details: '2024',
            text: 'Over six months in the West Nile region of Uganda, I photographed the people I encountered and the places I came to know. Between Us developed through these encounters, moving between moments of play, everyday interactions, and observations of the surrounding landscape.'
        },
        spreads: [
            { type: 'offset', images: [3, 2] },
            { type: 'duo',    images: [7, 10] },
            { type: 'wide',   images: [4] },
            { type: 'offset', images: [5, 11] },
            { type: 'duo',    images: [13, 17] },
            { type: 'wide',   images: [6] },
            { type: 'offset', images: [8, 18] },
            { type: 'wide',   images: [9] },
            { type: 'offset', images: [12, 20] },
            { type: 'wide',   images: [14] },
            { type: 'duo',    images: [15, 16] },
            { type: 'wide',   images: [19] },
            { type: 'wide',   images: [21] }
        ]
    },
    {
        name: 'Moribund',
        year: '2022',   // PLACEHOLDER - shown under the album on the Work page
        folder: 'albums/moribund',
        imageCount: 20,
        coverImage: '006',
        coverExtension: 'jpg',
        firstImageExtension: 'gif',
        // Title, year line and text above the GIF (same look as the other albums)
        intro: {
            title: 'Moribund',
            details: '2022',
            text: 'Moribund is an ongoing project exploring the changing landscapes of Central Anatolia through three lakes facing severe drought: Eber, Akşehir, and Seyfe. Through multimedia stories combining photography, text, and sound, it traces the environmental and social consequences of their decline, looking at the relationship between water, landscape, and the people whose lives are built around it.'
        }
    }
]
};

// Get column width based on viewport
function getColumnWidth() {
    if (window.innerWidth <= 800) return 0.5;   // 2 columns
    if (window.innerWidth <= 1200) return 0.333; // 3 columns
    return 0.25;                                  // 4 columns
}

// Small grid version of a homepage photo (made by make_thumbs.py).
// Album photos, GIFs and photos not listed in image-sizes.js yet use the original file.
function photoSrc(path) {
    const listed = typeof IMAGE_SIZES !== 'undefined' && IMAGE_SIZES[path];
    if (!listed || !path.startsWith('images/') || path.endsWith('.gif')) return path;
    const slash = path.lastIndexOf('/');
    return `${path.slice(0, slash)}/thumbs/${path.slice(slash + 1)}`;
}

// Create a lazy-loading photo that shows the thumbnail and opens the original.
// Width/height let the page reserve space so only visible photos load.
function createPhoto(path, alt) {
    const img = document.createElement('img');
    img.alt = alt;
    img.loading = 'lazy';
    img.decoding = 'async';

    const size = typeof IMAGE_SIZES !== 'undefined' && IMAGE_SIZES[path];
    if (size) {
        img.width = size[0];
        img.height = size[1];
    }

    img.src = photoSrc(path);
    img.dataset.full = path;
    // img.modalGallery (set by e.g. the carousel) lets the full-size view step through a set
    img.addEventListener('click', () => openModal(path, img.modalGallery));
    return img;
}

// Modal functions
// When a photo is opened from a set (e.g. the Moribund carousel), the
// full-size view can step through that set with arrows / keys / swipes
let modalGallery = null;
let modalIndex = 0;

function openModal(src, gallery) {
    const modal = document.getElementById('modal');
    const modalImage = document.getElementById('modalImage');
    modalGallery = gallery && gallery.length > 1 ? gallery : null;
    modalIndex = modalGallery ? Math.max(0, modalGallery.indexOf(src)) : 0;
    modalImage.src = src;
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
    preloadModalNeighbours();
}

function stepModal(direction) {
    if (!modalGallery) return;
    modalIndex = (modalIndex + direction + modalGallery.length) % modalGallery.length;
    document.getElementById('modalImage').src = modalGallery[modalIndex];
    preloadModalNeighbours();
}

// Start loading the previous and next full-size photos so arrows feel instant
function preloadModalNeighbours() {
    if (!modalGallery) return;
    [-1, 1].forEach(offset => {
        const i = (modalIndex + offset + modalGallery.length) % modalGallery.length;
        new Image().src = modalGallery[i];
    });
}

function closeModal() {
    const modal = document.getElementById('modal');
    modal.classList.remove('active');
    document.body.style.overflow = 'auto';
    modalGallery = null;
}

// Initialize modal handlers
function initModal() {
    const modal = document.getElementById('modal');
    if (!modal) return;

    // No buttons on screen: click anywhere outside the photo (or press Esc) to close.
    // On the photo itself, the outer 20% on each side steps to the previous / next one.
    const modalImage = document.getElementById('modalImage');
    const EDGE = 0.20;
    const sideOf = (e) => {
        if (!modalGallery) return 0;
        const box = modalImage.getBoundingClientRect();
        const x = (e.clientX - box.left) / box.width;
        return x < EDGE ? -1 : x > 1 - EDGE ? 1 : 0;
    };
    modal.addEventListener('click', (e) => {
        if (e.target !== modalImage) closeModal();
        else if (sideOf(e)) stepModal(sideOf(e));
    });
    // Normal hand pointer over the clickable edges, plain arrow elsewhere on the photo
    modalImage.addEventListener('mousemove', (e) => {
        modalImage.style.cursor = sideOf(e) ? 'pointer' : 'default';
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeModal();
        if (!modal.classList.contains('active')) return;
        if (e.key === 'ArrowLeft') stepModal(-1);
        if (e.key === 'ArrowRight') stepModal(1);
    });

    // Swipe on touch screens
    let touchStartX = null;
    modal.addEventListener('touchstart', (e) => {
        touchStartX = e.touches[0].clientX;
    }, { passive: true });
    modal.addEventListener('touchend', (e) => {
        if (touchStartX === null) return;
        const deltaX = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(deltaX) > 40) stepModal(deltaX < 0 ? 1 : -1);
        touchStartX = null;
    });
}

// Initialize gallery grid
function initGallery(gridSelector, masonry = true) {
    const grid = document.querySelector(gridSelector);
    if (!grid) return;

    let msnry = null;

    if (CONFIG.gallery.totalImages === 0) return;

    const fragment = document.createDocumentFragment();

    for (let i = CONFIG.gallery.totalImages; i >= 1; i--) {
        const fileName = String(i).padStart(3, '0');
        const item = document.createElement('div');
        item.className = 'grid-item';
        const img = createPhoto(`images/${fileName}.jpg`, `Gallery Image ${fileName}`);
        item.appendChild(img);
        fragment.appendChild(item);
    }

    grid.appendChild(fragment);

    if (masonry) {
        msnry = new Masonry(grid, {
            itemSelector: '.grid-item',
            columnWidth: '.grid-item',
            gutter: window.innerWidth <= 500 ? 12 :
                    window.innerWidth <= 800 ? 20 : 50,
            percentPosition: false,
            transitionDuration: '0.2s'
        });

        if (!gridSelector.includes('#imagesGrid')) {
            galleryMasonry = msnry;
        }

        const imgLoad = imagesLoaded(grid);
        imgLoad.on('progress', function (instance, image) {
            setTimeout(() => {
                msnry.reloadItems();
                msnry.layout();
            }, 100);
        });
        imgLoad.on('always', function () {
            setTimeout(() => {
                msnry.reloadItems();
                msnry.layout();
            }, 100);
        });
    }
}

// Build a one-image-at-a-time carousel with prev/next arrows
let activeCarousel = null;

function createCarousel(images) {
    const carousel = document.createElement('div');
    carousel.className = 'carousel';

    const viewport = document.createElement('div');
    viewport.className = 'carousel-viewport';

    const track = document.createElement('div');
    track.className = 'carousel-track';

    const count = images.length;

    // Full-size view steps through the carousel's photos
    const gallery = images.map(img => img.dataset.full);
    images.forEach(img => { img.modalGallery = gallery; });

    const addSlide = (img) => {
        const slide = document.createElement('div');
        slide.className = 'carousel-slide';
        slide.appendChild(img);
        track.appendChild(slide);
    };

    const cloneImage = (img) => {
        const clone = img.cloneNode();
        clone.addEventListener('click', () => openModal(clone.dataset.full, gallery));
        return clone;
    };

    // Three copies of the set (clones, originals, clones) so the strip
    // can keep going in either direction and loop seamlessly
    images.forEach(img => { img.loading = 'eager'; });
    images.forEach(img => addSlide(cloneImage(img)));
    images.forEach(img => addSlide(img));
    images.forEach(img => addSlide(cloneImage(img)));

    viewport.appendChild(track);

    const arrow = (direction, label, path) => {
        const button = document.createElement('button');
        button.className = `carousel-arrow carousel-arrow-${direction}`;
        button.type = 'button';
        button.setAttribute('aria-label', label);
        button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
        return button;
    };

    const prev = arrow('prev', 'Previous image', 'M15 5l-7 7 7 7');
    const next = arrow('next', 'Next image', 'M9 5l7 7-7 7');

    // Start on the first original (the middle copy)
    let index = count;

    // Same breakpoints as the galleries: 4 / 3 / 2 pictures visible
    function getPerView() {
        return Math.round(1 / getColumnWidth());
    }

    function setPosition(animate) {
        track.style.transition = animate ? '' : 'none';
        track.style.transform = `translateX(-${index * 100 / getPerView()}%)`;
    }

    // If we've drifted into a cloned copy, jump to the matching
    // original without animating - it looks identical, so it's invisible
    function normalize() {
        if (index >= count && index < count * 2) return;
        index = count + ((index - count) % count + count) % count;
        setPosition(false);
        track.offsetHeight; // apply the jump before the next animation
    }

    function step(direction) {
        if (count <= getPerView()) return;
        normalize();
        index += direction;
        setPosition(true);
    }

    function refresh() {
        carousel.classList.toggle('carousel-static', count <= getPerView());
        if (count <= getPerView()) index = count;
        normalize();
        setPosition(false);
    }

    track.addEventListener('transitionend', (e) => {
        // Ignore image hover fades bubbling up from the slides
        if (e.target === track) normalize();
    });

    prev.addEventListener('click', () => step(-1));
    next.addEventListener('click', () => step(1));

    // Swipe support on touch screens
    let touchStartX = null;
    viewport.addEventListener('touchstart', (e) => {
        touchStartX = e.touches[0].clientX;
    }, { passive: true });
    viewport.addEventListener('touchend', (e) => {
        if (touchStartX === null) return;
        const deltaX = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(deltaX) > 40) step(deltaX < 0 ? 1 : -1);
        touchStartX = null;
    });

    carousel.append(viewport, prev, next);
    refresh();

    activeCarousel = {
        prev: () => step(-1),
        next: () => step(1),
        refresh
    };

    return carousel;
}

// Keyboard arrows move the carousel (unless the modal is open)
document.addEventListener('keydown', (e) => {
    if (!activeCarousel) return;
    const modal = document.getElementById('modal');
    if (modal && modal.classList.contains('active')) return;
    if (e.key === 'ArrowLeft') activeCarousel.prev();
    if (e.key === 'ArrowRight') activeCarousel.next();
});

// Build a magazine-style layout from an album's intro and spreads
function createEditorial(album, nextAlbum, openAlbum) {
    const fragment = document.createDocumentFragment();

    const el = (tag, className, text) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text) node.textContent = text;
        return node;
    };

    // Every photo in page order, so the full-size view steps through the sequence
    const photos = [];

    const photo = (number) => {
        const fileName = String(number).padStart(3, '0');
        const img = createPhoto(`${album.folder}/${fileName}.jpg`, `${album.name} - Image ${fileName}`);
        photos.push(img);
        return img;
    };

    if (album.intro && album.intro.image) {
        const hero = el('figure', 'editorial-hero');
        const img = photo(album.intro.image);
        img.loading = 'eager';
        hero.appendChild(img);
        fragment.appendChild(hero);
    }

    if (album.intro) {
        const header = el('div', 'editorial-header');
        header.appendChild(el('h2', 'editorial-title', album.intro.title));
        if (album.intro.details) {
            header.appendChild(el('p', 'editorial-details', album.intro.details));
        }
        if (album.intro.text) {
            header.appendChild(el('p', 'editorial-intro', album.intro.text));
        }
        fragment.appendChild(header);
    }

    (album.spreads || []).forEach(spread => {
        const section = el('section', `editorial-spread editorial-${spread.type}`);

        spread.images.forEach((number, i) => {
            const figure = el('figure', `editorial-figure editorial-figure-${i + 1}`);
            const img = photo(number);
            if (img.height > img.width) figure.classList.add('is-portrait');
            figure.appendChild(img);
            section.appendChild(figure);
        });

        if (spread.label || spread.title || spread.text) {
            const text = el('div', 'editorial-text');
            if (spread.label) text.appendChild(el('span', 'editorial-label', spread.label));
            if (spread.title) text.appendChild(el('h3', 'editorial-heading', spread.title));
            if (spread.text) text.appendChild(el('p', 'editorial-body', spread.text));
            section.appendChild(text);
        }

        fragment.appendChild(section);
    });

    const gallery = photos.map(img => img.dataset.full);
    photos.forEach(img => { img.modalGallery = gallery; });

    if (nextAlbum) {
        const next = el('button', 'editorial-next', 'Next project');
        next.type = 'button';
        next.addEventListener('click', () => openAlbum(nextAlbum));
        fragment.appendChild(next);
    }

    return fragment;
}

// Initialize work page with albums
function initWorkPage() {
    const albumsView = document.getElementById('albumsView');
    const imagesGrid = document.getElementById('imagesGrid');
    const imagesWrapper = document.querySelector('.images-wrapper');

    let msnry = null;

    function displayAlbums() {
        document.body.classList.remove('album-with-title');
        albumsView.style.display = 'grid';
        imagesWrapper.style.display = 'none';
        albumsView.innerHTML = '';

        CONFIG.albums.forEach(album => {
            const albumItem = document.createElement('div');
            albumItem.className = 'album-item';
            albumItem.innerHTML = `
                <img src="${photoSrc(`${album.folder}/${album.coverImage}.${album.coverExtension || 'jpg'}`)}" alt="${album.name}" class="album-thumbnail">
                <div class="album-caption">
                    <span class="album-name">${album.name}</span>
                    <span class="album-year">${album.year || ''}</span>
                </div>
            `;
            albumItem.addEventListener('click', () => openAlbum(album));
            albumsView.appendChild(albumItem);
        });
        // Columns are laid out by CSS grid (see #albumsView in styles.css)
    }

    function displayAlbumImages(album) {
        currentAlbum = album;
        // Softer header name while an album with its own title is open
        document.body.classList.toggle('album-with-title', !!(album.intro && album.intro.title));        albumsView.style.display = 'none';
        imagesWrapper.style.display = 'block';
        imagesGrid.innerHTML = '';
        activeCarousel = null;
        imagesGrid.classList.toggle(
            'moribund-grid',
            album.name === 'Moribund'
        );
        imagesGrid.classList.toggle(
            'editorial-grid',
            album.layout === 'editorial'
        );
        imagesGrid.classList.toggle(
            'zine-grid',
            album.theme === 'zine'
        );
        imagesGrid.classList.toggle(
            'timeline-grid',
            !!album.timeline
        );

        if (album.layout === 'editorial') {
            if (msnry) {
                msnry.destroy();
                msnry = null;
            }
            workPageMasonry.msnry = null;
            const albums = CONFIG.albums;
            const nextAlbum = albums[(albums.indexOf(album) + 1) % albums.length];
            imagesGrid.appendChild(createEditorial(album, nextAlbum, openAlbum));
            alignIntroToFirstImage();
            return;
        }

        const fragment = document.createDocumentFragment();

        // Title, year line and text, built the same way as the editorial albums
        if (album.intro) {
            const header = document.createElement('div');
            header.className = 'editorial-header';
            const add = (tag, className, text) => {
                if (!text) return;
                const node = document.createElement(tag);
                node.className = className;
                node.textContent = text;
                header.appendChild(node);
            };
            add('h2', 'editorial-title', album.intro.title);
            add('p', 'editorial-details', album.intro.details);
            add('p', 'editorial-intro', album.intro.text);
            fragment.appendChild(header);
        }

        const isMoribund = album.name === 'Moribund';
        const carouselImages = [];

        for (let i = 1; i <= album.imageCount; i++) {
            const fileName = String(i).padStart(3, '0');

            const extension =
                (i === 1 && album.firstImageExtension)
                ? album.firstImageExtension
                : 'jpg';

            const img = createPhoto(
                `${album.folder}/${fileName}.${extension}`,
                `${album.name} - Image ${fileName}`
            );

            // Moribund: everything after the opening GIF goes into the carousel
            if (isMoribund && i > 1) {
                carouselImages.push(img);
                continue;
            }

            const item = document.createElement('div');
            item.className = 'grid-item';

            if (i === 1 && isMoribund) {
                item.classList.add('opening-item');
            }

            item.appendChild(img);
            fragment.appendChild(item);
        }

        if (carouselImages.length) {
            fragment.appendChild(createCarousel(carouselImages));
        }

        imagesGrid.appendChild(fragment);
        alignIntroToFirstImage();


        if (msnry) {
            msnry.destroy();
            msnry = null;
        }

        if (album.name !== 'Moribund') {

            msnry = new Masonry(imagesGrid, {
                itemSelector: '.grid-item',
                columnWidth: '.grid-item',
                gutter: window.innerWidth <= 500 ? 12 :
                        window.innerWidth <= 800 ? 20 : 50,
                percentPosition: false,
                transitionDuration: '0.2s'
            });

            workPageMasonry.msnry = msnry;

            const imgLoad = imagesLoaded(imagesGrid);

            imgLoad.on('progress', function () {
                msnry.reloadItems();
                msnry.layout();
            });

            imgLoad.on('always', function () {
                msnry.reloadItems();
                msnry.layout();
            });

        } else {
            workPageMasonry.msnry = null;
        }
    }

    // Each album gets its own address (e.g. work.html#passerby), so the
    // browser's back button returns to the album list instead of leaving the page
    function albumSlug(album) {
        return album.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    }

    function openAlbum(album) {
        history.pushState(null, '', `#${albumSlug(album)}`);
        displayAlbumImages(album);
        window.scrollTo(0, 0);
    }

    // Show whatever the address points to: an album, or the album list
    function showFromAddress() {
        const slug = decodeURIComponent(location.hash.slice(1));
        const album = CONFIG.albums.find(a => albumSlug(a) === slug);
        const modal = document.getElementById('modal');
        if (modal && modal.classList.contains('active')) closeModal();
        if (album) {
            displayAlbumImages(album);
        } else {
            displayAlbums();
        }
    }

    window.addEventListener('popstate', showFromAddress);
    showFromAddress();
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    initModal();

    // Initialize index.html gallery
    const grid = document.querySelector('.masonry-three-columns:not(#imagesGrid)');
    if (grid && grid.id !== 'imagesGrid') {
        initGallery('.masonry-three-columns:not(#imagesGrid)');
    }
});

// Line an album's title block up with the left edge of its first picture
// (and keep it no wider than that picture). Re-run when the picture
// loads and when the window is resized.
function alignIntroToFirstImage() {
    const grid = document.getElementById('imagesGrid');
    const header = grid && grid.querySelector('.editorial-header');
    const img = header && grid.querySelector('img');
    if (!img) return;

    const place = () => {
        if (!header.isConnected) return;
        // Some pictures only get their size once loaded; wait for that
        if (img.getBoundingClientRect().width === 0) return;
        header.style.marginLeft = '0px';
        const offset = img.getBoundingClientRect().left - header.getBoundingClientRect().left;
        header.style.marginLeft = `${Math.max(0, offset)}px`;
        header.style.maxWidth = `${Math.min(720, img.getBoundingClientRect().width)}px`;
    };

    place();
    if (!img.complete) img.addEventListener('load', place, { once: true });
}

// Global resize handler for all Masonry instances
window.addEventListener('resize', () => {
    alignIntroToFirstImage();

    if (galleryMasonry) {
        galleryMasonry.options.gutter =
            window.innerWidth <= 500 ? 12 :
            window.innerWidth <= 800 ? 20 : 50;
        galleryMasonry.reloadItems();
        galleryMasonry.layout();
    }

    if (workPageMasonry.msnry) {
        workPageMasonry.msnry.options.gutter =
            window.innerWidth <= 500 ? 12 :
            window.innerWidth <= 800 ? 20 : 50;
        workPageMasonry.msnry.reloadItems();
        workPageMasonry.msnry.layout();
    }

    if (activeCarousel) {
        activeCarousel.refresh();
    }
});