// Alte Links ohne Fach (https://…/#/tp/ausprobieren, aus der Zeit, als hier nur eine App lag) ins Standardfach weiterleiten.
// Der Hash kommt nicht beim Server an, deshalb hier im Browser. Läuft vor dem Aufbau der Seite, damit nichts aufblitzt.
(function () {
  var standard = document.querySelector('meta[name="merici-standard"]');
  var fach = standard && standard.content;
  if (fach && /^[a-z-]+$/.test(fach) && /^#\//.test(location.hash)) location.replace(fach + "/" + location.search + location.hash);
})();
