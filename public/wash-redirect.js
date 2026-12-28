// QR на терминале самообслуживания: /wash/… — страница «открыть приложение ONVI / скачать»
// (public/wash.html). nginx отдаёт её сам; здесь — запасной путь для хостингов без этого правила.
// Отдельный файл, а не скрипт в index.html: встроенные скрипты запрещены CSP (csp.ts).
if (location.pathname.indexOf('/wash/') === 0) {
  location.replace(
    '/wash.html?from=' +
      encodeURIComponent(location.pathname + location.search)
  );
}
