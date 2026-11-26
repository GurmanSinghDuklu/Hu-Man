/**
 * The home page's project tabs (components/home/ProjectTabs.astro). Without this script both
 * projects show one after the other; with it they become ARIA tabs: click or press Enter to open
 * one, arrow keys move between tabs (and open them), Home and End jump to the first and last.
 */
for (const list of document.querySelectorAll<HTMLElement>('[data-pt-tabs]')) {
  const tabs = [...list.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls') ?? ''));
  if (!tabs.length || panels.some((p) => !p)) continue;

  const open = (index: number, focus = false) => {
    tabs.forEach((tab, i) => {
      const on = i === index;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      const panel = panels[i]!;
      panel.hidden = !on;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      panel.tabIndex = 0;
    });
    if (focus) tabs[index]!.focus();
  };

  list.hidden = false;
  open(0);

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => open(i));
    tab.addEventListener('keydown', (e) => {
      const last = tabs.length - 1;
      const to =
        e.key === 'ArrowRight' || e.key === 'ArrowDown'
          ? (i + 1) % tabs.length
          : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
            ? (i - 1 + tabs.length) % tabs.length
            : e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? last
                : -1;
      if (to < 0) return;
      e.preventDefault();
      open(to, true);
    });
  });
}

export {};
