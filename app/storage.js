'use strict';
const AppStorage = (() => {
  const stories = 'airspace-flight-stories';
  const failures = new Map();
  const notice = document.createElement('div');
  notice.id = 'storage-warning';
  notice.setAttribute('role', 'alert');
  let timeout;
  function warn() {
    clearTimeout(timeout);
    if (!failures.size) return notice.remove();
    notice.textContent =
      'Storage full or unavailable. Unsaved: ' +
      [...failures.values()].join(', ') +
      '. Free space on the TV and try again.';
    (document.querySelector('dialog:modal') || document.body).append(notice);
    timeout = setTimeout(() => notice.remove(), 9000);
  }
  // Only discard regenerable stories. Never delete settings to make room.
  function write(key, value, label) {
    try {
      let data = JSON.stringify(value);
      try {
        localStorage.setItem(key, data);
      } catch (error) {
        if (error.name !== 'QuotaExceededError') throw error;
        if (key !== stories) {
          localStorage.removeItem(stories);
          localStorage.setItem(key, data);
        } else {
          let entries = value.entries;
          while (entries.length > 1) {
            entries = entries.slice(Math.ceil(entries.length / 2));
            try {
              localStorage.setItem(key, JSON.stringify({ ...value, entries }));
              break;
            } catch (e) {
              if (e.name !== 'QuotaExceededError' || entries.length === 1) throw e;
            }
          }
          if (value.entries.length <= 1) throw error;
        }
      }
      if (failures.delete(key)) warn();
      return true;
    } catch {
      failures.set(key, label);
      warn();
      return false;
    }
  }
  document.addEventListener(
    'close',
    () => {
      if (notice.isConnected || notice.parentNode) warn();
    },
    true,
  );
  return { write, stories, failures };
})();
