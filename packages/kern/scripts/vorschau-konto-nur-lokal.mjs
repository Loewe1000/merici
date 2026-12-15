// Vorschau der einheitlichen Anmeldung: der Verteiler soll nur auf 127.0.0.1 lauschen, nie im Netz (er bindet sonst an alle Adressen).
// Wird nur vom Vorschau-Skript mit `node --import` vor den Verteiler geschaltet, im Server ändert sich dafür nichts.
import net from "node:net";

const original = net.Server.prototype.listen;
net.Server.prototype.listen = function (...args) {
  if (typeof args[0] === "number" && typeof args[1] !== "string") args.splice(1, 0, "127.0.0.1");
  return original.apply(this, args);
};
