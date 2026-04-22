(function () {
  let data = [];

  const container = document.getElementById('catalog-container');
  const resultCount = document.getElementById('result-count');
  const searchInput = document.getElementById('search-input');
  const genreSelect = document.getElementById('genre-filter');
  const directorSelect = document.getElementById('director-filter');
  const ratingSelect = document.getElementById('rating-filter');
  const sortSelect = document.getElementById('sort-select');

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function unique(values) {
    return Array.from(new Set(values.filter(Boolean))).sort(function (a, b) {
      return a.localeCompare(b);
    });
  }

  function populateSelect(select, values) {
    const frag = document.createDocumentFragment();
    values.forEach(function (v) {
      const opt = document.createElement('option');
      opt.value = v;
      opt.textContent = v;
      frag.appendChild(opt);
    });
    select.appendChild(frag);
  }

  function yearNum(y) {
    const n = parseInt(y, 10);
    return Number.isFinite(n) ? n : 0;
  }

  let slideshowTimers = [];

  function stopSlideshows() {
    slideshowTimers.forEach(function (id) { clearInterval(id); });
    slideshowTimers = [];
  }

  function setupSlideshow(wrap, delay) {
    const slides = wrap.querySelectorAll('.slide');
    const dots = wrap.querySelectorAll('.slide-dot');
    if (slides.length <= 1) return;

    let index = 0;
    let timer = null;

    function advance() {
      slides[index].classList.remove('active');
      if (dots[index]) dots[index].classList.remove('active');
      index = (index + 1) % slides.length;
      slides[index].classList.add('active');
      if (dots[index]) dots[index].classList.add('active');
    }

    wrap.addEventListener('mouseenter', function () {
      if (timer) return;
      timer = setInterval(advance, delay);
      slideshowTimers.push(timer);
    });

    wrap.addEventListener('mouseleave', function () {
      if (!timer) return;
      clearInterval(timer);
      slideshowTimers = slideshowTimers.filter(function (t) { return t !== timer; });
      timer = null;
    });
  }

  function renderFilms(films) {
    stopSlideshows();
    container.innerHTML = '';
    if (films.length === 0) {
      resultCount.textContent = 'No films match your filters.';
      return;
    }
    resultCount.textContent =
      films.length + (films.length === 1 ? ' film' : ' films');

    const frag = document.createDocumentFragment();
    films.forEach(function (f) {
      const card = document.createElement('article');
      card.className = 'catalog-item film-card';

      const genres = Array.isArray(f.genre) ? f.genre : [];
      const genreHtml = genres
        .map(function (g) {
          return '<span class="film-tag">' + escapeHtml(g) + '</span>';
        })
        .join('');

      const images = Array.isArray(f.images) ? f.images : [];
      const hasImage = images.length > 0;

      let mediaHtml;
      if (hasImage) {
        const slidesHtml = images
          .map(function (src, i) {
            return (
              '<img class="slide catalog-image' + (i === 0 ? ' active' : '') + '"' +
              ' src="' + escapeHtml(src) + '"' +
              ' alt="' + escapeHtml(f.name || '') + '"' +
              ' loading="lazy"' +
              ' onerror="handleSlideError(this);">'
            );
          })
          .join('');
        const dotsHtml =
          images.length > 1
            ? '<div class="slide-dots">' +
              images
                .map(function (_, i) {
                  return '<span class="slide-dot' + (i === 0 ? ' active' : '') + '"></span>';
                })
                .join('') +
              '</div>'
            : '';
        mediaHtml =
          '<div class="film-image-wrap slideshow" data-count="' + images.length + '">' +
            slidesHtml +
            dotsHtml +
            '<span class="film-rating">' + escapeHtml(f.rating || 'NR') + '</span>' +
          '</div>';
      } else {
        mediaHtml =
          '<div class="film-image-wrap no-image">' +
            '<div class="catalog-image placeholder-image">No image</div>' +
            '<span class="film-rating">' + escapeHtml(f.rating || 'NR') + '</span>' +
          '</div>';
      }

      card.innerHTML =
        mediaHtml +
        '<div class="catalog-title">' + escapeHtml(f.name || 'Untitled') + '</div>' +
        '<div class="catalog-meta">' +
          escapeHtml(f.director || 'Unknown director') + ' • ' +
          escapeHtml(String(f.year || '')) + ' • ' +
          escapeHtml(f.runtime || '') +
        '</div>' +
        '<div class="film-tags">' + genreHtml + '</div>';

      frag.appendChild(card);
    });
    container.appendChild(frag);

    const slideshows = container.querySelectorAll('.slideshow');
    slideshows.forEach(function (wrap) {
      setupSlideshow(wrap, 1500);
    });
  }

  function applyFilters() {
    const q = (searchInput.value || '').trim().toLowerCase();
    const genre = genreSelect.value;
    const director = directorSelect.value;
    const rating = ratingSelect.value;
    const sortBy = sortSelect.value;

    let out = data.filter(function (f) {
      if (genre !== 'All') {
        const genres = Array.isArray(f.genre) ? f.genre : [];
        if (genres.indexOf(genre) === -1) return false;
      }
      if (director !== 'All' && f.director !== director) return false;
      if (rating !== 'All' && f.rating !== rating) return false;

      if (q) {
        const hay = ((f.name || '') + ' ' + (f.director || '')).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    out.sort(function (a, b) {
      switch (sortBy) {
        case 'title':
          return (a.name || '').localeCompare(b.name || '');
        case 'year-desc':
          return yearNum(b.year) - yearNum(a.year);
        case 'year-asc':
          return yearNum(a.year) - yearNum(b.year);
        case 'director':
          return (a.director || '').localeCompare(b.director || '');
        case 'id':
        default:
          return (a.film || 0) - (b.film || 0);
      }
    });

    renderFilms(out);
  }

  window.filterFilms = applyFilters;

  window.handleSlideError = function (img) {
    const wrap = img.closest('.slideshow');
    img.remove();
    if (!wrap) return;
    const remaining = wrap.querySelectorAll('.slide');
    if (remaining.length === 0) {
      const dots = wrap.querySelector('.slide-dots');
      if (dots) dots.remove();
      wrap.classList.remove('slideshow');
      wrap.classList.add('no-image');
      const ph = document.createElement('div');
      ph.className = 'catalog-image placeholder-image';
      ph.textContent = 'No image';
      wrap.insertBefore(ph, wrap.firstChild);
    } else if (!wrap.querySelector('.slide.active')) {
      remaining[0].classList.add('active');
      const dots = wrap.querySelectorAll('.slide-dot');
      if (dots[0]) dots[0].classList.add('active');
    }
  };

  function initFilters() {
    const allGenres = unique(
      data.reduce(function (acc, f) {
        return acc.concat(Array.isArray(f.genre) ? f.genre : []);
      }, [])
    );
    const allDirectors = unique(data.map(function (f) { return f.director; }));
    const allRatings = unique(data.map(function (f) { return f.rating; }));

    populateSelect(genreSelect, allGenres);
    populateSelect(directorSelect, allDirectors);
    populateSelect(ratingSelect, allRatings);
  }

  function showFatalError(msg) {
    resultCount.textContent = '';
    container.innerHTML = '<p class="catalog-error">' + msg + '</p>';
  }

  fetch('films.json')
    .then(function (response) {
      if (!response.ok) {
        throw new Error('HTTP ' + response.status + ' ' + response.statusText);
      }
      return response.json();
    })
    .then(function (json) {
      if (!Array.isArray(json)) {
        throw new Error('Expected an array of films.');
      }
      data = json;
      initFilters();
      applyFilters();
    })
    .catch(function (err) {
      console.error('Failed to load films.json:', err);
      showFatalError(
        'Could not load <code>films.json</code>. ' +
        'If you opened this page directly as a file, run it through a local ' +
        'server (e.g. <code>python -m http.server</code>) and reload.'
      );
    });
})();
