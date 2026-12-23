// Anmeldung der Oberfläche „U-Boot-Jagd“ (Regeln: ../../uboot.ts).
import { registriereSpielUi } from "@schule/kern/src/ui/spiele/registry";
import { UbootJagd, UbootVorschau } from "./UbootJagd";

registriereSpielUi("uboot-jagd", { solo: UbootJagd, vorschau: UbootVorschau, welt: "meer" });
