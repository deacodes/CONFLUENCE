(() => {
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));
  const requested = new URLSearchParams(location.search).get('id');
  const fieldIcons = {
    'Eligibility': 'ph-graduation-cap',
    'Grade / age requirements': 'ph-user',
    'Participation type': 'ph-users-three',
    'Team size': 'ph-users-three',
    'Categories': 'ph-tag',
    'Competition type': 'ph-microphone-stage',
    'Debate format': 'ph-scales',
    'Start date': 'ph-calendar-blank',
    'End date': 'ph-calendar-check',
    'Location': 'ph-map-pin',
    'Venue': 'ph-map-pin-line',
    'Fee': 'ph-currency-circle-dollar',
    'Registration deadline': 'ph-hourglass-low',
    'Payment deadline': 'ph-credit-card',
    'Selection process': 'ph-list-checks',
    'Serial number': 'ph-hash',
    'Organiser': 'ph-buildings',
    'Application link': 'ph-arrow-square-out',
    'Official event page': 'ph-info'
  };

  const fields = (selector, pairs) => {
    document.querySelector(selector).innerHTML = pairs
      .filter(([, value]) => String(value || '').trim())
      .map(([label, value]) => `<div class="fact"><dt><i class="ph ${fieldIcons[label] || 'ph-info'}" aria-hidden="true"></i>${esc(label)}</dt><dd>${esc(value)}</dd></div>`)
      .join('');
  };

  function relatedCard(competition) {
    const initials = (competition.name.match(/\b[\p{L}\d]/gu) || []).slice(0, 2).join('').toUpperCase() || 'CO';
    const logo = competition.logo
      ? `<img src="${esc(competition.logo)}" alt="" loading="lazy">`
      : esc(initials);
    const tags = [
      [competition.location, 'ph-map-pin'],
      [competition.format, 'ph-scales'],
      [competition.participation, 'ph-users-three']
    ].filter(([value]) => value)
      .map(([value, icon]) => `<span><i class="ph ${icon}" aria-hidden="true"></i> ${esc(value)}</span>`)
      .join('');

    return `<a class="related-item" href="${ConfluenceCompetitions.link(competition)}"><span class="related-logo">${logo}</span><span><span class="related-title">${esc(competition.name)}</span><span class="related-tags">${tags}</span></span><span class="related-arrow"><i class="ph ph-arrow-square-out" aria-hidden="true"></i></span></a>`;
  }

  function render(item, rows) {
    if (!item) {
      document.querySelector('#title').textContent = 'Competition not found';
      document.querySelector('#organiser').textContent = 'This opportunity may have been removed from the live sheet.';
      document.querySelector('#statusBadge').textContent = 'No matching listing';
      document.querySelector('#related').innerHTML = rows.slice(0, 4).map(relatedCard).join('');
      return;
    }

    document.title = `${item.name} — Confluence`;
    document.querySelector('#title').textContent = item.name;
    document.querySelector('#organiser').textContent = `Organised by ${item.organiser || 'Organiser not listed'}`;
    const logo = document.querySelector('#logo');
    if (item.logo) {
      logo.innerHTML = `<img src="${esc(item.logo)}" alt="${esc(item.name)} logo">`;
      logo.classList.add('has-image');
    } else {
      logo.textContent = (item.name.match(/\b[\p{L}\d]/gu) || []).slice(0, 2).join('').toUpperCase() || 'CO';
    }

    document.querySelector('#description').textContent = item.description
      || 'Competition information is supplied by the organiser. Check the official event page for the latest details.';
    const status = ConfluenceCompetitions.deadlineLabel(item);
    const category = item.categories || item.eligibility;
    const badge = document.querySelector('#statusBadge');
    badge.dataset.competitionStatus = '';
    badge.dataset.deadline = item.deadline || '';
    badge.dataset.startDate = item.startDate || '';
    badge.dataset.endDate = item.endDate || '';
    ConfluenceCompetitions.refreshCountdowns(document);

    const tagIcons = {
      Type: 'ph-microphone-stage',
      Format: 'ph-scales',
      Location: 'ph-map-pin',
      Entry: 'ph-users-three',
      Category: 'ph-tag'
    };
    const tagClasses = {
      Type: 'type',
      Format: 'format',
      Location: 'location',
      Entry: 'entry',
      Category: 'level'
    };
    document.querySelector('#tags').innerHTML = [
      ['Type', item.type],
      ['Format', item.format],
      ['Location', item.location],
      ['Entry', item.participation],
      ['Category', category]
    ].filter(([, value]) => value)
      .map(([label, value]) => `<span class="tag ${tagClasses[label]}"><i class="ph ${tagIcons[label]}" aria-hidden="true"></i>${esc(label)} · ${esc(value)}</span>`)
      .join('');

    const date = value => value ? ConfluenceCompetitions.formatDate(value) : '';
    const quickIcons = {
      'Competition dates': 'ph-calendar-dots',
      'Registration deadline': 'ph-hourglass-low',
      'Location': 'ph-map-pin',
      'Application status': 'ph-clock-countdown'
    };
    document.querySelector('#quick').innerHTML = [
      ['Competition dates', [date(item.startDate), date(item.endDate)].filter(Boolean).join(' – ')],
      ['Registration deadline', date(item.deadline)],
      ['Location', item.location],
      ['Application status', status]
    ].map(([label, value]) => `<div class="quick-item"><dt><i class="ph ${quickIcons[label]}" aria-hidden="true"></i>${esc(label)}</dt><dd${label === 'Application status' ? ' data-status-label-copy' : ''}>${esc(value || 'Not provided')}</dd></div>`)
      .join('');

    fields('#participation', [
      ['Eligibility', item.eligibility],
      ['Grade / age requirements', item.age],
      ['Participation type', item.participation],
      ['Team size', item.teamSize],
      ['Categories', item.categories]
    ]);
    fields('#event', [
      ['Competition type', item.type],
      ['Debate format', item.format],
      ['Start date', date(item.startDate)],
      ['End date', date(item.endDate)],
      ['Location', item.location],
      ['Venue', item.venue]
    ]);
    fields('#fees', [
      ['Fee', item.fee],
      ['Registration deadline', date(item.deadline)],
      ['Payment deadline', date(item.paymentDeadline)],
      ['Selection process', item.selection]
    ]);
    fields('#verification', [
      ['Serial number', item.id],
      ['Organiser', item.organiser],
      ['Application link', item.applicationLink ? 'Available' : 'Not provided'],
      ['Official event page', item.officialWebsite ? 'Available' : 'Not provided']
    ]);

    const app = document.querySelector('#applicationAction');
    app.hidden = true;
    if (item.applicationLink && /^https?:\/\//i.test(item.applicationLink)) {
      app.href = item.applicationLink;
      app.target = '_blank';
      app.rel = 'noopener noreferrer';
      app.hidden = false;
    }

    const official = document.querySelector('#eventAction');
    official.hidden = false;
    official.removeAttribute('href');
    official.removeAttribute('target');
    official.removeAttribute('rel');
    if (item.officialWebsite && /^https?:\/\//i.test(item.officialWebsite)) {
      official.href = item.officialWebsite;
      official.target = '_blank';
      official.rel = 'noopener noreferrer';
      official.classList.remove('disabled');
      official.removeAttribute('aria-disabled');
    } else {
      official.classList.add('disabled');
      official.setAttribute('aria-disabled', 'true');
    }

    const related = rows.filter(row => row.id !== item.id)
      .map(row => ({
        row,
        score: (row.format && row.format === item.format ? 2 : 0)
          + (row.type && row.type === item.type ? 1 : 0)
          + (row.location && row.location === item.location ? 1 : 0)
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map(entry => entry.row);
    document.querySelector('#related').innerHTML = related.length
      ? related.map(relatedCard).join('')
      : '<p>No other competitions are currently listed.</p>';
  }

  async function load() {
    try {
      const rows = await ConfluenceCompetitions.load();
      const item = rows.find(row => row.id === requested) || rows.find(row => row.name === requested);
      render(item, rows);
    } catch (error) {
      document.querySelector('#title').textContent = 'Competition details unavailable';
      document.querySelector('#organiser').textContent = 'The live competition sheet could not be reached. Check your connection and retry.';
      document.querySelector('#statusBadge').textContent = 'Unable to load';
      document.querySelector('#related').innerHTML = '<button id="retryDetail" type="button">Retry</button>';
      document.querySelector('#retryDetail').addEventListener('click', load);
    }
  }

  const menu = document.querySelector('.menu');
  const nav = document.querySelector('.nav');
  menu?.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  });
  load();
  setInterval(load, 300000);
  setInterval(() => ConfluenceCompetitions.refreshCountdowns(document), 60000);
})();
