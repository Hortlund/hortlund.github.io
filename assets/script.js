const currentPage = window.location.pathname.split("/").pop() || "index.html";
const configuredNavPage = document.body.dataset.navPage;
const navPage = configuredNavPage || (currentPage.startsWith("app-") ? "apps.html" : currentPage);

document.querySelectorAll("[data-nav]").forEach((link) => {
  const href = link.getAttribute("href");
  const hrefPage = href.split("/").filter(Boolean).pop() || "index.html";
  if (hrefPage === navPage || (navPage === "" && hrefPage === "index.html")) {
    link.classList.add("active");
    link.setAttribute("aria-current", "page");
  }
});

document.querySelectorAll("[data-current-year]").forEach((node) => {
  node.textContent = new Date().getFullYear();
});

document.querySelectorAll('a[target="_blank"]').forEach((link) => {
  const relTokens = new Set((link.getAttribute("rel") || "").split(/\s+/).filter(Boolean));
  relTokens.add("noopener");
  relTokens.add("noreferrer");
  link.setAttribute("rel", Array.from(relTokens).join(" "));
});

const imageLinks = document.querySelectorAll('a[data-image-viewer]');
if (imageLinks.length && typeof HTMLDialogElement !== 'undefined') {
  const viewer = document.createElement('dialog');
  viewer.className = 'image-viewer';
  viewer.setAttribute('aria-label', 'Image preview');
  viewer.innerHTML = `
    <form method="dialog">
      <button type="submit" autofocus>Close <span aria-hidden="true">×</span></button>
    </form>
    <img alt="">
  `;
  document.body.appendChild(viewer);

  const fullImage = viewer.querySelector('img');
  let trigger;

  imageLinks.forEach((link) => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      event.preventDefault();
      trigger = link;
      fullImage.alt = link.querySelector('img').alt;
      fullImage.src = link.href;
      viewer.showModal();
    });
  });

  viewer.addEventListener('click', (event) => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', () => trigger.focus({ preventScroll: true }));
}

const lilPostList = document.querySelector('[data-lil-post-list]');
if (lilPostList) {
  const controls = document.querySelector('[data-lil-controls]');
  const searchInput = document.querySelector('[data-lil-search]');
  const tagFilter = document.querySelector('[data-lil-tag-filter]');
  const countNode = document.querySelector('[data-lil-post-count]');
  const clearButton = document.querySelector('[data-lil-clear]');
  const emptyNode = document.querySelector('[data-lil-empty]');
  const normalize = (value) => value.toLowerCase().trim();

  const posts = Array.from(lilPostList.querySelectorAll('.log-row')).sort((a, b) => {
    const dateDiff = new Date(b.dataset.date || 0) - new Date(a.dataset.date || 0);
    if (dateDiff !== 0) return dateDiff;
    return Number(b.dataset.order || 0) - Number(a.dataset.order || 0);
  });

  const months = new Map();
  const monthFormat = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });

  const notes = posts.map((post) => {
    const monthKey = post.querySelector('time').dateTime.slice(0, 7);
    if (!months.has(monthKey)) {
      const section = document.createElement('section');
      section.className = 'log-month';

      const heading = document.createElement('h2');
      heading.textContent = monthFormat.format(new Date(monthKey));
      heading.id = `notes-${monthKey}`;
      section.setAttribute('aria-labelledby', heading.id);

      const list = document.createElement('div');
      list.className = 'log-month-notes';
      section.append(heading, list);
      lilPostList.appendChild(section);
      months.set(monthKey, { section, list });
    }

    months.get(monthKey).list.appendChild(post);
    const topics = (post.dataset.tags || '').split(',').map((tag) => tag.trim()).filter(Boolean);
    return { post, monthKey, topics, text: normalize(`${post.textContent} ${topics.join(' ')}`) };
  });

  const topics = new Set(notes.flatMap((note) => note.topics));
  Array.from(topics).sort((a, b) => a.localeCompare(b)).forEach((topic) => {
    tagFilter.add(new Option(topic, topic));
  });

  function applyLilFilters() {
    const query = normalize(searchInput.value);
    const topic = tagFilter.value;
    let visible = 0;
    const visibleMonths = new Set();

    notes.forEach((note) => {
      const matchesQuery = note.text.includes(query);
      const matchesTopic = !topic || note.topics.includes(topic);
      note.post.hidden = !matchesQuery || !matchesTopic;
      if (!note.post.hidden) {
        visible += 1;
        visibleMonths.add(note.monthKey);
      }
    });

    months.forEach(({ section }, monthKey) => {
      section.hidden = !visibleMonths.has(monthKey);
    });
    countNode.textContent = visible === notes.length
      ? `${notes.length} notes`
      : `${visible} of ${notes.length} notes`;
    emptyNode.hidden = visible !== 0;
    clearButton.hidden = !searchInput.value && !topic;
  }

  clearButton.addEventListener('click', () => {
    searchInput.value = '';
    tagFilter.value = '';
    applyLilFilters();
    searchInput.focus();
  });
  searchInput.addEventListener('input', applyLilFilters);
  tagFilter.addEventListener('change', applyLilFilters);
  controls.hidden = false;
  applyLilFilters();
}
