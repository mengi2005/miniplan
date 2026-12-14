const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };

export const Icon = {
  schedule: () => <svg viewBox="0 0 24 24" {...S}><rect x="3.5" y="5" width="17" height="15" rx="4" /><path d="M8 3v4M16 3v4M3.5 10h17" /><circle cx="12" cy="15" r="1.2" fill="currentColor" /></svg>,
  map: () => <svg viewBox="0 0 24 24" {...S}><path d="M3.5 6.5l5-2.5 7 3 5-2.5v13l-5 2.5-7-3-5 2.5z" /><path d="M8.5 4v13M15.5 7v13" /></svg>,
  place: () => <svg viewBox="0 0 24 24" {...S}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>,
  ticket: () => <svg viewBox="0 0 24 24" {...S}><path d="M4 7.5A2.5 2.5 0 016.5 5h11A2.5 2.5 0 0120 7.5V10a2 2 0 000 4v2.5a2.5 2.5 0 01-2.5 2.5h-11A2.5 2.5 0 014 16.5V14a2 2 0 000-4z" /><path d="M14 6v12" strokeDasharray="2 2.5" /></svg>,
  wallet: () => <svg viewBox="0 0 24 24" {...S}><rect x="3.5" y="6" width="17" height="13" rx="3.5" /><path d="M3.5 10h17M15.5 14.5h2" /><path d="M6 6l9-3 1.5 3" /></svg>,
  plus: () => <svg viewBox="0 0 24 24" {...S} strokeWidth="3"><path d="M12 5v14M5 12h14" /></svg>,
  close: () => <svg viewBox="0 0 24 24" {...S} strokeWidth="2.6"><path d="M5 5l14 14M19 5L5 19" /></svg>,
  check: () => <svg viewBox="0 0 24 24" {...S} strokeWidth="3.2"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>,
  left: () => <svg viewBox="0 0 24 24" {...S} strokeWidth="2.6"><path d="M15 5l-7 7 7 7" /></svg>,
  right: () => <svg viewBox="0 0 24 24" {...S} strokeWidth="2.6"><path d="M9 5l7 7-7 7" /></svg>,
  calendar: () => <svg viewBox="0 0 24 24" {...S}><rect x="3.5" y="5" width="17" height="15" rx="4" /><path d="M8 3v4M16 3v4" /><circle cx="8.5" cy="14" r="1" fill="currentColor" /><circle cx="12" cy="14" r="1" fill="currentColor" /><circle cx="15.5" cy="14" r="1" fill="currentColor" /></svg>,
  search: () => <svg viewBox="0 0 24 24" {...S}><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4 4" /></svg>,
  upload: () => <svg viewBox="0 0 24 24" {...S} strokeWidth="2.6"><path d="M12 16V5M7 9.5l5-5 5 5M5 19h14" /></svg>,
  gear: () => <svg viewBox="0 0 24 24" {...S}><circle cx="12" cy="12" r="3" /><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" /></svg>,
  nav: () => <svg viewBox="0 0 24 24" {...S}><path d="M4 11l16-7-7 16-2-7z" /></svg>,
  edit: () => <svg viewBox="0 0 24 24" {...S}><path d="M4 20h4L19 9l-4-4L4 16z" /></svg>,
  trash: () => <svg viewBox="0 0 24 24" {...S}><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" /></svg>,
  file: () => <svg viewBox="0 0 24 24" {...S}><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4" /></svg>,
};
